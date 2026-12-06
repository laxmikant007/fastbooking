"use client";
import { MapPin, Clock, Check, CreditCard, CalendarDays } from "lucide-react";

const frame = "overflow-hidden rounded-2xl border border-hair bg-white shadow-card";
const dot = (c: string) => <span className={`h-1.5 w-1.5 rounded-full ${c}`} />;

/** Feature 1 — multi-location management. */
export function BranchesPreview() {
  const rows = [
    { name: "Downtown Clinic", city: "Mumbai", staff: 8, open: true },
    { name: "Westside Studio", city: "Pune", staff: 5, open: true },
    { name: "Airport Road", city: "Bengaluru", staff: 6, open: false },
  ];
  return (
    <div className={frame}>
      <div className="flex items-center justify-between border-b border-hair px-4 py-3">
        <span className="text-[13px] font-medium text-coal">Branches</span>
        <span className="text-[11px] text-ash">3 locations</span>
      </div>
      <div className="divide-y divide-hair">
        {rows.map((r) => (
          <div key={r.name} className="flex items-center gap-3 px-4 py-3">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-mist"><MapPin className="h-4 w-4 text-emer" /></span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium text-coal">{r.name}</div>
              <div className="text-[11.5px] text-ash">{r.city} · {r.staff} staff</div>
            </div>
            <span className="flex items-center gap-1.5 text-[11.5px] text-ash">
              {dot(r.open ? "bg-emer" : "bg-hair-strong")} {r.open ? "Open" : "Closed"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Feature 2 — intelligent scheduling: a day column with slots, one highlighted available. */
export function SchedulePreview() {
  const slots = ["09:00", "09:45", "10:30", "11:15", "12:00", "12:45"];
  const taken = new Set(["09:45", "11:15"]);
  const pick = "10:30";
  return (
    <div className={frame}>
      <div className="flex items-center justify-between border-b border-hair px-4 py-3">
        <span className="flex items-center gap-1.5 text-[13px] font-medium text-coal"><CalendarDays className="h-4 w-4 text-emer" /> Mon 7 Dec · Dr. Mehta</span>
        <span className="text-[11px] text-ash">60 min</span>
      </div>
      <div className="grid grid-cols-3 gap-2 p-4">
        {slots.map((s) => {
          const isTaken = taken.has(s);
          const isPick = s === pick;
          return (
            <div key={s} className={`rounded-lg border px-2 py-2 text-center text-[13px] font-medium ${isPick ? "border-emer bg-emer text-white" : isTaken ? "border-hair bg-mist text-ash line-through" : "border-hair-strong bg-white text-coal"}`}>
              {s}
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-1.5 border-t border-hair px-4 py-2.5 text-[11.5px] text-emer-ink">
        <Clock className="h-3.5 w-3.5" /> Computed from hours, staff schedule & live bookings
      </div>
    </div>
  );
}

/** Feature 3 — team management. */
export function TeamPreview() {
  const team = [
    { i: "AM", n: "Dr. Anita Mehta", r: "Dentist", t: "bg-emer", tags: ["Consult", "Cleaning"] },
    { i: "JP", n: "Jordan Pierce", r: "Stylist", t: "bg-[#5b6cc6]", tags: ["Cut", "Color"] },
    { i: "RV", n: "Ravi Varma", r: "Physio", t: "bg-[#c47a3b]", tags: ["Therapy"] },
  ];
  return (
    <div className={frame}>
      <div className="flex items-center justify-between border-b border-hair px-4 py-3">
        <span className="text-[13px] font-medium text-coal">Team</span>
        <span className="text-[11px] text-ash">Across 3 branches</span>
      </div>
      <div className="divide-y divide-hair">
        {team.map((m) => (
          <div key={m.i} className="flex items-center gap-3 px-4 py-3">
            <span className={`grid h-8 w-8 place-items-center rounded-full text-[11px] font-semibold text-white ${m.t}`}>{m.i}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium text-coal">{m.n}</div>
              <div className="text-[11.5px] text-ash">{m.r} · Mon–Sat</div>
            </div>
            <div className="hidden gap-1 sm:flex">
              {m.tags.map((t) => <span key={t} className="rounded-md bg-mist px-1.5 py-0.5 text-[10.5px] text-coal/70">{t}</span>)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Feature 4 — payments & customers. */
export function PaymentsPreview() {
  const tx = [
    { n: "Rhea Kapoor", s: "Dental consultation", a: "₹1,200", ok: true },
    { n: "Daniel Shaw", s: "Hair & styling", a: "₹1,900", ok: true },
    { n: "Marco Rossi", s: "Full service wash", a: "₹800", ok: false },
  ];
  return (
    <div className={frame}>
      <div className="flex items-center justify-between border-b border-hair px-4 py-3">
        <span className="flex items-center gap-1.5 text-[13px] font-medium text-coal"><CreditCard className="h-4 w-4 text-emer" /> Payments</span>
        <span className="text-[11px] text-ash">Today</span>
      </div>
      <div className="divide-y divide-hair">
        {tx.map((t) => (
          <div key={t.n} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium text-coal">{t.n}</div>
              <div className="truncate text-[11.5px] text-ash">{t.s}</div>
            </div>
            <span className="text-[13px] font-semibold tabular-nums text-coal">{t.a}</span>
            <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${t.ok ? "bg-emer-tint text-emer-ink" : "bg-[#F3F0E9] text-[#8a7a4e]"}`}>
              {t.ok ? <><Check className="h-3 w-3" /> Paid</> : "Pending"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
