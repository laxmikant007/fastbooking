"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Card, Select, Spinner } from "@/components/ui";
import { Logo } from "@/components/Logo";

interface Named { _id: string; name: string; photoUrl?: string }
interface Service { _id: string; name: string; basePrice: number; durationMin: number; photoUrl?: string }
interface Slot { start: string; end: string; employeeId: string; resourceIds: string[] }

const todayISO = () => new Date().toISOString().slice(0, 10);
const fmt = (iso: string) => new Date(iso).toISOString().slice(11, 16);

export default function BookPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [businesses, setBusinesses] = useState<Named[]>([]);
  const [branches, setBranches] = useState<Named[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [businessId, setBusinessId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [date, setDate] = useState(todayISO());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [status, setStatus] = useState<"idle" | "booking" | "done">("idle");
  const [msg, setMsg] = useState("");

  // Register-first: a logged-out visitor is sent to sign in / create an account, then returned here.
  useEffect(() => {
    if (loading) return;
    if (!user) {
      const here = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/book";
      router.replace(`/login?next=${encodeURIComponent(here)}`);
    }
  }, [loading, user, router]);

  useEffect(() => { api.get<Named[]>("/public/businesses").then(setBusinesses).catch(() => {}); }, []);
  useEffect(() => {
    setBranches([]); setBranchId("");
    if (businessId) api.get<Named[]>(`/public/businesses/${businessId}/branches`).then(setBranches).catch(() => {});
  }, [businessId]);
  useEffect(() => {
    setServices([]); setServiceId("");
    if (branchId) api.get<{ services: Service[] }>(`/public/branches/${branchId}/services`).then((r) => setServices(r.services)).catch(() => {});
  }, [branchId]);

  const service = useMemo(() => services.find((s) => s._id === serviceId), [services, serviceId]);
  const business = useMemo(() => businesses.find((b) => b._id === businessId), [businesses, businessId]);

  // Prefill from the homepage search (?business=&branch=&service=&date=), then auto-find.
  const prefill = useRef<null | { branch: string; service: string }>(null);
  const autoFind = useRef(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const p = new URLSearchParams(window.location.search);
    const biz = p.get("business");
    if (!biz) return;
    prefill.current = { branch: p.get("branch") || "", service: p.get("service") || "" };
    if (p.get("date")) setDate(p.get("date")!);
    setBusinessId(biz);
  }, []);
  useEffect(() => {
    const pf = prefill.current;
    if (pf?.branch && branches.some((b) => b._id === pf.branch)) setBranchId(pf.branch);
  }, [branches]);
  useEffect(() => {
    const pf = prefill.current;
    if (pf?.service && services.some((s) => s._id === pf.service)) {
      setServiceId(pf.service);
      autoFind.current = true;
      prefill.current = null;
    }
  }, [services]);
  useEffect(() => {
    if (autoFind.current && serviceId && branchId) {
      autoFind.current = false;
      void findSlots();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId, branchId]);

  async function findSlots() {
    if (!branchId || !serviceId) return;
    setLoadingSlots(true); setSlot(null); setSlots([]);
    try {
      const r = await api.get<{ slots: Slot[] }>(`/availability?branchId=${branchId}&serviceId=${serviceId}&date=${date}`);
      setSlots(r.slots);
    } finally { setLoadingSlots(false); }
  }

  async function book() {
    if (!slot || !service) return;
    setStatus("booking"); setMsg("");
    try {
      // The server resolves the guest's profile under this hotel — no customerId sent from the client.
      const held = await api.post<{ groupId: string }>("/bookings/hold", {
        branchId,
        items: [{ serviceId, employeeId: slot.employeeId, resourceIds: slot.resourceIds, slotStart: slot.start, slotEnd: slot.end }],
      });
      const origin = window.location.origin;
      // Hosted Stripe Checkout; the verified webhook confirms the booking server-side.
      const { url } = await api.post<{ url: string }>("/payments/checkout", {
        groupId: held.groupId,
        successUrl: `${origin}/me/?booked=1`,
        cancelUrl: `${origin}/book/`,
      });
      window.location.href = url;
    } catch (e) {
      setStatus("idle"); setMsg((e as Error).message);
    }
  }

  if (loading || !user) return <main className="flex min-h-screen items-center justify-center bg-mist"><Spinner /></main>;

  return (
    <main className="min-h-screen bg-mist pb-16">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-6 py-5">
        <Link href="/"><Logo className="h-7" /></Link>
        <Link href="/" className="text-[14px] text-ash transition hover:text-coal">Home</Link>
      </div>
      <div className="mx-auto max-w-2xl px-6">
        <h1 className="font-serif text-[30px] font-normal tracking-tight text-coal">Book a room</h1>
        <p className="mb-5 mt-1 text-[14px] text-ash">Choose a hotel, property, room and check-in time.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {business?.photoUrl && (
        <div className="mb-5 overflow-hidden rounded-2xl border border-hair">
          <img src={business.photoUrl} alt={business.name} className="h-44 w-full object-cover" />
          <div className="bg-white px-4 py-3 text-[15px] font-semibold text-coal">{business.name}</div>
        </div>
      )}
      <Card className="space-y-4 p-6">
        <Select label="Hotel" value={businessId} onChange={(e) => setBusinessId(e.target.value)}>
          <option value="">Select a hotel…</option>
          {businesses.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
        </Select>
        {businessId && (
          <Select label="Property" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
            <option value="">Select a property…</option>
            {branches.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
          </Select>
        )}
        {branchId && (
          <Select label="Room" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            <option value="">Select a room…</option>
            {services.map((s) => <option key={s._id} value={s._id}>{s.name} · ₹{s.basePrice}/night</option>)}
          </Select>
        )}
        {serviceId && (
          <div className="flex items-end gap-3">
            <label className="block flex-1">
              <span className="label">Check-in date</span>
              <input type="date" className="input" value={date} min={todayISO()} onChange={(e) => setDate(e.target.value)} />
            </label>
            <Button variant="ghost" onClick={findSlots}>Find rooms</Button>
          </div>
        )}
        {loadingSlots && <div className="flex justify-center py-4"><Spinner /></div>}
        {!loadingSlots && slots.length > 0 && (
          <div>
            <span className="label">Available check-in times</span>
            <div className="flex flex-wrap gap-2">
              {slots.map((s) => (
                <button key={s.start + s.employeeId} onClick={() => setSlot(s)}
                  className={`pill border ${slot === s ? "border-acc bg-acc/15 text-acc" : "border-line text-coal hover:border-acc/50"}`}>
                  {fmt(s.start)}
                </button>
              ))}
            </div>
          </div>
        )}
        {!loadingSlots && serviceId && slots.length === 0 && <p className="text-sm text-mute">No availability — try another date.</p>}

        {slot && (
          <div className="rounded-xl border border-line bg-ink-700/50 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {service?.photoUrl && <img src={service.photoUrl} alt={service.name} className="mb-3 h-32 w-full rounded-lg object-cover" />}
            <div className="text-sm text-mute">Review</div>
            <div className="mt-1 font-medium">{service?.name} · {date} · check-in {fmt(slot.start)}</div>
            <div className="mt-1 text-sm text-mute">Total ₹{service?.basePrice}/night · booking as {user.name || user.email}</div>
            <Button className="mt-4 w-full" onClick={book} disabled={status === "booking"}>
              {status === "booking" ? "Processing…" : "Confirm & pay (test)"}
            </Button>
            {msg && <p className="mt-2 text-sm text-red-600">{msg}</p>}
          </div>
        )}
      </Card>
      </div>
    </main>
  );
}
