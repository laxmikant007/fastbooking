"use client";
/* eslint-disable @next/next/no-img-element */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Users, CheckCircle2, Compass, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { inr } from "@/lib/hotels";
import { CustomerNav } from "@/components/customer/CustomerNav";
import { StatusPill, Spinner } from "@/components/ui";

interface Booking {
  _id: string; start: string; end: string; status: string; totalPrice: number; rooms?: number; guests?: number;
  services: { name: string }[]; hotel: { name?: string | null; city?: string | null; photoUrl?: string | null }; property?: string | null;
}
type Tab = "upcoming" | "completed" | "cancelled";
const ref = (id: string) => `FB-${id.slice(-6).toUpperCase()}`;
const fmtDate = (s: string) => new Date(s).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function BookingsInner() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>("upcoming");
  const [justBooked, setJustBooked] = useState(false);

  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);

  const q = useQuery({ queryKey: ["me-bookings"], queryFn: () => api.get<Booking[]>("/me/appointments"), enabled: !!user });

  // Returned from Stripe — the webhook confirms server-side; poll briefly.
  useEffect(() => {
    if (!params.get("booked")) return;
    setJustBooked(true);
    const t = [1500, 3500, 6000].map((ms) => setTimeout(() => q.refetch(), ms));
    return () => t.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const now = Date.now();
  const groups = useMemo(() => {
    const all = q.data ?? [];
    return {
      upcoming: all.filter((b) => b.status === "CONFIRMED" && +new Date(b.start) >= now),
      completed: all.filter((b) => b.status === "COMPLETED" || (b.status === "CONFIRMED" && +new Date(b.start) < now)),
      cancelled: all.filter((b) => b.status === "CANCELLED" || b.status === "NO_SHOW"),
    };
  }, [q.data, now]);

  async function cancel(id: string) { await api.post(`/bookings/${id}/cancel`, {}); q.refetch(); }

  if (loading || !user) return <div className="flex min-h-screen items-center justify-center bg-white"><Spinner /></div>;
  const list = groups[tab];

  return (
    <div className="min-h-screen bg-white">
      <CustomerNav />
      <main className="mx-auto max-w-[900px] px-5 py-8 lg:px-8">
        <h1 className="font-serif text-[30px] tracking-tight text-coal">My bookings</h1>
        <p className="mt-1 text-[14px] text-ash">{user.name || user.email}</p>

        {justBooked && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-brand/30 bg-brand/5 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
            <div className="text-[14px] text-coal">
              <div className="font-semibold">Payment successful — your booking is confirmed.</div>
              <div className="text-ash">A confirmation email with your receipt is on its way. Your stay appears below.</div>
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-1 border-b border-hair">
          {(["upcoming", "completed", "cancelled"] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`-mb-px border-b-2 px-4 py-2.5 text-[14px] font-medium capitalize transition ${tab === t ? "border-brand text-coal" : "border-transparent text-ash hover:text-coal"}`}>
              {t} {groups[t].length > 0 && <span className="ml-1 text-ash">({groups[t].length})</span>}
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-4">
          {q.isLoading ? Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-mist" />)
            : list.length === 0 ? <EmptyTrips tab={tab} />
            : list.map((b) => <BookingCard key={b._id} b={b} onCancel={tab === "upcoming" ? () => cancel(b._id) : undefined} />)}
        </div>
      </main>
    </div>
  );
}

function BookingCard({ b, onCancel }: { b: Booking; onCancel?: () => void }) {
  const n = Math.max(1, Math.round((+new Date(b.end) - +new Date(b.start)) / 86_400_000));
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-hair sm:flex-row">
      <div className="h-40 w-full shrink-0 bg-mist sm:h-auto sm:w-56">
        {b.hotel.photoUrl ? <img src={b.hotel.photoUrl} alt={b.hotel.name ?? ""} className="h-full w-full object-cover" /> : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-[16px] font-semibold text-coal">{b.hotel.name || "Hotel"}</h3>
            {(b.hotel.city || b.property) && <p className="mt-0.5 flex items-center gap-1 text-[13px] text-ash"><MapPin className="h-3.5 w-3.5" /> {b.property || b.hotel.city}</p>}
          </div>
          <StatusPill status={b.status} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-mist/60 px-3 py-2 text-[13px]">
          <span className="font-semibold text-coal">{fmtDate(b.start)}</span>
          <ArrowRight className="h-3.5 w-3.5 text-ash" />
          <span className="font-semibold text-coal">{fmtDate(b.end)}</span>
          <span className="text-ash">· {n} night{n > 1 ? "s" : ""}</span>
        </div>
        <div className="mt-1 text-[12.5px] text-ash">{b.services.map((s) => s.name).join(", ") || "Room"}</div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <div className="text-[12.5px] text-ash">Ref {ref(b._id)} · <Users className="inline h-3.5 w-3.5" /> {b.guests ?? 1} · <span className="font-semibold text-coal">{inr(b.totalPrice)}</span></div>
          {onCancel && <button onClick={onCancel} className="text-[13px] font-medium text-red-600 hover:underline">Cancel</button>}
        </div>
      </div>
    </div>
  );
}

function EmptyTrips({ tab }: { tab: Tab }) {
  return (
    <div className="rounded-2xl border border-dashed border-hair-strong bg-mist/40 px-6 py-16 text-center">
      <Compass className="mx-auto h-8 w-8 text-ash" />
      <p className="mt-3 text-[16px] font-semibold text-coal">{tab === "upcoming" ? "No trips booked yet." : `No ${tab} bookings.`}</p>
      <p className="mt-1 text-[14px] text-ash">Discover your next stay and find a place worth travelling for.</p>
      <Link href="/me" className="mt-5 inline-block rounded-xl bg-brand px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-brand-dark">Explore hotels</Link>
    </div>
  );
}

export default function MyBookingsPage() {
  return <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-white"><Spinner /></div>}><BookingsInner /></Suspense>;
}
