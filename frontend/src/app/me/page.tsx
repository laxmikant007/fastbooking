"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, StatusPill, Button, Spinner } from "@/components/ui";
import { Logo } from "@/components/Logo";
import { PushRegistrar } from "@/components/PushRegistrar";

interface Appt { _id: string; start: string; end: string; status: string; totalPrice: number; services: { name: string }[] }

export default function CustomerPortal() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const { data, refetch } = useQuery({ queryKey: ["me-appts"], queryFn: () => api.get<Appt[]>("/me/appointments"), enabled: !!user });

  const [justBooked, setJustBooked] = useState(false);
  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);
  // Returned from Stripe Checkout — the webhook confirms server-side; poll a moment for it to land.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!new URLSearchParams(window.location.search).get("booked")) return;
    setJustBooked(true);
    const timers = [1500, 3500, 6000].map((ms) => setTimeout(() => refetch(), ms));
    return () => timers.forEach(clearTimeout);
  }, [refetch]);

  if (loading || !user) return <div className="flex min-h-screen items-center justify-center"><Spinner /></div>;

  const now = Date.now();
  const upcoming = (data ?? []).filter((a) => +new Date(a.start) >= now && a.status !== "CANCELLED");
  const past = (data ?? []).filter((a) => +new Date(a.start) < now || a.status === "CANCELLED");

  async function cancel(id: string) { await api.post(`/bookings/${id}/cancel`, {}); refetch(); }

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <PushRegistrar />
      <Link href="/" className="mb-7 inline-block"><Logo className="h-7" /></Link>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">My appointments</h1>
          <p className="text-sm text-mute">{user.name || user.email}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/book" className="btn-primary">Book</Link>
          <Button variant="ghost" onClick={() => { logout(); router.push("/login"); }}>Sign out</Button>
        </div>
      </div>

      {justBooked && (
        <div className="mb-4 rounded-xl border border-acc/40 bg-acc/10 p-4 text-sm text-acc">
          ✅ Payment successful — your booking is being confirmed. It will appear below in a moment.
        </div>
      )}

      <Card>
        <h2 className="mb-3 text-lg font-medium">Upcoming</h2>
        {!upcoming.length && <p className="text-sm text-mute">No upcoming appointments. <Link href="/book" className="text-acc">Book one →</Link></p>}
        <div className="divide-y divide-line">
          {upcoming.map((a) => (
            <div key={a._id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <div className="font-medium">{a.services.map((s) => s.name).join(", ") || "Appointment"}</div>
                <div className="text-mute">{new Date(a.start).toLocaleString()} · ₹{a.totalPrice}</div>
              </div>
              <div className="flex items-center gap-3">
                <StatusPill status={a.status} />
                <button onClick={() => cancel(a._id)} className="text-xs text-red-600 hover:underline">Cancel</button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-4">
        <h2 className="mb-3 text-lg font-medium">History</h2>
        {!past.length && <p className="text-sm text-mute">No past appointments.</p>}
        <div className="divide-y divide-line">
          {past.slice(0, 20).map((a) => (
            <div key={a._id} className="flex items-center justify-between py-2 text-sm">
              <span className="text-mute">{new Date(a.start).toLocaleDateString()} · {a.services.map((s) => s.name).join(", ")}</span>
              <StatusPill status={a.status} />
            </div>
          ))}
        </div>
      </Card>
    </main>
  );
}
