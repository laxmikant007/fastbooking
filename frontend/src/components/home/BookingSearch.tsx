"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Building2, Sparkles, Calendar, Search, User } from "lucide-react";
import { api } from "@/lib/api";
import { Container, Display } from "./primitives";

interface Named { _id: string; name: string }
interface Service { _id: string; name: string; basePrice: number; durationMin: number }
const today = () => new Date().toISOString().slice(0, 10);

function Field({ icon: Icon, label, children, last }: { icon: typeof MapPin; label: string; children: React.ReactNode; last?: boolean }) {
  return (
    <div className={`flex items-center gap-3 px-4 py-3 ${last ? "" : "border-b border-hair sm:border-b-0 sm:border-r"}`}>
      <Icon className="h-[18px] w-[18px] shrink-0 text-emer" />
      <label className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium uppercase tracking-wide text-ash">{label}</span>
        {children}
      </label>
    </div>
  );
}
const selectCls = "mt-0.5 w-full cursor-pointer bg-transparent text-[14.5px] font-medium text-coal outline-none disabled:cursor-not-allowed disabled:text-ash";

export function BookingSearch() {
  const router = useRouter();
  const [businesses, setBusinesses] = useState<Named[]>([]);
  const [branches, setBranches] = useState<Named[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [businessId, setBusinessId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [date, setDate] = useState(today());

  useEffect(() => { api.get<Named[]>("/public/businesses").then(setBusinesses).catch(() => {}); }, []);
  useEffect(() => {
    setBranches([]); setBranchId("");
    if (businessId) api.get<Named[]>(`/public/businesses/${businessId}/branches`).then(setBranches).catch(() => {});
  }, [businessId]);
  useEffect(() => {
    setServices([]); setServiceId("");
    if (branchId) api.get<{ services: Service[] }>(`/public/branches/${branchId}/services`).then((r) => setServices(r.services)).catch(() => {});
  }, [branchId]);

  const ready = useMemo(() => branchId && serviceId && date, [branchId, serviceId, date]);

  function findSlots() {
    const q = new URLSearchParams({ business: businessId, branch: branchId, service: serviceId, date }).toString();
    router.push(`/book/?${q}`);
  }

  return (
    <section id="book" className="scroll-mt-20 bg-mist">
      <Container className="py-20 lg:py-28">
        <div className="max-w-2xl">
          <Display as="h2" className="text-[32px] leading-[1.08] sm:text-[44px]">
            Your next appointment is just a few clicks away.
          </Display>
          <p className="mt-4 text-[17px] leading-relaxed text-coal/70">
            Discover services, choose your preferred location and find a time that works.
          </p>
        </div>

        <div className="mt-8 overflow-hidden rounded-2xl border border-hair bg-white shadow-card">
          <div className="grid sm:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
            <Field icon={Building2} label="Business">
              <select className={selectCls} value={businessId} onChange={(e) => setBusinessId(e.target.value)}>
                <option value="">Choose a business</option>
                {businesses.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
              </select>
            </Field>
            <Field icon={MapPin} label="Location">
              <select className={selectCls} value={branchId} onChange={(e) => setBranchId(e.target.value)} disabled={!businessId}>
                <option value="">{businessId ? "Choose a branch" : "Select business first"}</option>
                {branches.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
              </select>
            </Field>
            <Field icon={Sparkles} label="Service">
              <select className={selectCls} value={serviceId} onChange={(e) => setServiceId(e.target.value)} disabled={!branchId}>
                <option value="">{branchId ? "Choose a service" : "Select branch first"}</option>
                {services.map((s) => <option key={s._id} value={s._id}>{s.name} · ₹{s.basePrice}</option>)}
              </select>
            </Field>
            <Field icon={Calendar} label="Date" last>
              <input type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} className={`${selectCls} [color-scheme:light]`} />
            </Field>
          </div>
          <div className="flex flex-col items-stretch gap-3 border-t border-hair px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-1.5 text-[13px] text-ash">
              <User className="h-4 w-4" /> Preferred provider is matched to each available slot.
            </span>
            <button onClick={findSlots} disabled={!ready} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emer px-6 py-3 text-[15px] font-semibold text-white transition hover:bg-emer-dark disabled:cursor-not-allowed disabled:opacity-50">
              <Search className="h-[18px] w-[18px]" /> Find available slots
            </button>
          </div>
        </div>
      </Container>
    </section>
  );
}
