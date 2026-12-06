"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Card, Select, Spinner } from "@/components/ui";
import { Logo } from "@/components/Logo";

interface Named { _id: string; name: string }
interface Service { _id: string; name: string; basePrice: number; durationMin: number }
interface Slot { start: string; end: string; employeeId: string; resourceIds: string[] }

const todayISO = () => new Date().toISOString().slice(0, 10);
const fmt = (iso: string) => new Date(iso).toISOString().slice(11, 16);

export default function BookPage() {
  const { user, login } = useAuth();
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

  // Prefill from the homepage booking search (?business=&branch=&service=&date=), then auto-find.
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
      if (!user) { setMsg("Please sign in as a customer to continue."); setStatus("idle"); return; }
      const me = await api.get<{ _id: string }>("/me/customer");
      const held = await api.post<{ groupId: string }>("/bookings/hold", {
        branchId, customerId: me._id,
        items: [{ serviceId, employeeId: slot.employeeId, resourceIds: slot.resourceIds, slotStart: slot.start, slotEnd: slot.end }],
      });
      const origin = window.location.origin;
      // Redirect to hosted Stripe Checkout; the verified webhook confirms the booking server-side.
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

  if (status === "done") {
    return (
      <main className="mx-auto max-w-lg px-6 py-20 text-center">
        <Card>
          <div className="text-5xl">✅</div>
          <h1 className="mt-4 text-2xl font-semibold">Booking confirmed</h1>
          <p className="mt-2 text-mute">{msg}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/me" className="btn-primary">View my appointments</Link>
            <Link href="/book" className="btn-ghost" onClick={() => setStatus("idle")}>Book another</Link>
          </div>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-mist pb-16">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-6 py-5">
        <Link href="/"><Logo className="h-7" /></Link>
        <Link href="/" className="text-[14px] text-ash transition hover:text-coal">Home</Link>
      </div>
      <div className="mx-auto max-w-2xl px-6">
        <h1 className="font-serif text-[30px] font-normal tracking-tight text-coal">Book an appointment</h1>
        <p className="mb-5 mt-1 text-[14px] text-ash">Pick a business, location, service and time.</p>
      <Card className="space-y-4 p-6">
        <Select label="Business" value={businessId} onChange={(e) => setBusinessId(e.target.value)}>
          <option value="">Select a business…</option>
          {businesses.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
        </Select>
        {businessId && (
          <Select label="Branch" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
            <option value="">Select a branch…</option>
            {branches.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
          </Select>
        )}
        {branchId && (
          <Select label="Service" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            <option value="">Select a service…</option>
            {services.map((s) => <option key={s._id} value={s._id}>{s.name} · ₹{s.basePrice} · {s.durationMin}m</option>)}
          </Select>
        )}
        {serviceId && (
          <div className="flex items-end gap-3">
            <label className="block flex-1">
              <span className="label">Date</span>
              <input type="date" className="input" value={date} min={todayISO()} onChange={(e) => setDate(e.target.value)} />
            </label>
            <Button variant="ghost" onClick={findSlots}>Find slots</Button>
          </div>
        )}
        {loadingSlots && <div className="flex justify-center py-4"><Spinner /></div>}
        {!loadingSlots && slots.length > 0 && (
          <div>
            <span className="label">Available slots</span>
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
        {!loadingSlots && serviceId && slots.length === 0 && <p className="text-sm text-mute">No slots found — try another date.</p>}

        {slot && (
          <div className="rounded-xl border border-line bg-ink-700/50 p-4">
            <div className="text-sm text-mute">Review</div>
            <div className="mt-1 font-medium">{service?.name} · {date} · {fmt(slot.start)}–{fmt(slot.end)}</div>
            <div className="mt-1 text-sm text-mute">Total ₹{service?.basePrice}</div>
            {!user && <InlineLogin onLogin={login} />}
            <Button className="mt-4 w-full" onClick={book} disabled={status === "booking"}>
              {status === "booking" ? "Processing…" : user ? "Confirm & pay (test)" : "Sign in above, then confirm"}
            </Button>
            {msg && <p className="mt-2 text-sm text-red-600">{msg}</p>}
          </div>
        )}
      </Card>
      </div>
    </main>
  );
}

function InlineLogin({ onLogin }: { onLogin: (e: string, p: string) => Promise<unknown> }) {
  const [email, setEmail] = useState("customer@fastbooking.test");
  const [password, setPassword] = useState("Password123!");
  const [err, setErr] = useState("");
  return (
    <div className="mt-3 rounded-lg border border-line p-3">
      <div className="label">Sign in to confirm</div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email" />
        <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="password" />
        <Button variant="ghost" onClick={async () => { try { await onLogin(email, password); } catch (e) { setErr((e as Error).message); } }}>Sign in</Button>
      </div>
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
    </div>
  );
}
