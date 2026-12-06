"use client";
import { ChevronDown, Calendar, TrendingUp, Users, Check } from "lucide-react";

type Status = "Confirmed" | "Completed" | "Pending";
const STATUS: Record<Status, string> = {
  Confirmed: "bg-emer-tint text-emer-ink",
  Completed: "bg-[#EEF1FB] text-[#394a86]",
  Pending: "bg-[#F3F0E9] text-[#8a7a4e]",
};

const rows: { time: string; customer: string; service: string; staff: string; tone: string; status: Status }[] = [
  { time: "09:00", customer: "Rhea Kapoor", service: "Dental consultation", staff: "AM", tone: "bg-emer", status: "Confirmed" },
  { time: "10:30", customer: "Daniel Shaw", service: "Hair & styling", staff: "JP", tone: "bg-[#5b6cc6]", status: "Completed" },
  { time: "12:00", customer: "Aisha Khan", service: "Physio — follow up", staff: "RV", tone: "bg-[#c47a3b]", status: "Confirmed" },
  { time: "14:15", customer: "Marco Rossi", service: "Full service wash", staff: "TS", tone: "bg-[#3b9ea8]", status: "Pending" },
];

/** A believable FastBooking "Today" schedule — real-looking product UI, not an illustration. */
export function DashboardPreview() {
  return (
    <div className="overflow-hidden rounded-2xl border border-hair bg-white shadow-float">
      {/* chrome */}
      <div className="flex items-center justify-between border-b border-hair px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-md bg-emer text-[11px] font-bold text-white">F</span>
          <button className="flex items-center gap-1.5 rounded-lg border border-hair bg-mist px-2.5 py-1 text-[13px] font-medium text-coal">
            Downtown Clinic <ChevronDown className="h-3.5 w-3.5 text-ash" />
          </button>
        </div>
        <div className="flex items-center gap-1.5 text-[12px] text-ash">
          <Calendar className="h-3.5 w-3.5" /> Today, Mon 7 Dec
        </div>
      </div>

      {/* kpis */}
      <div className="grid grid-cols-3 divide-x divide-hair border-b border-hair">
        {[
          { icon: Calendar, label: "Appointments", value: "24" },
          { icon: TrendingUp, label: "Revenue", value: "₹38,200" },
          { icon: Users, label: "Utilization", value: "82%" },
        ].map((k) => (
          <div key={k.label} className="px-4 py-3">
            <k.icon className="h-4 w-4 text-emer" />
            <div className="mt-2 text-[19px] font-semibold tracking-tight text-coal">{k.value}</div>
            <div className="text-[11px] text-ash">{k.label}</div>
          </div>
        ))}
      </div>

      {/* schedule */}
      <div className="px-4 py-3">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[12px] font-medium text-coal">Today&rsquo;s schedule</span>
          <span className="text-[11px] text-ash">4 providers</span>
        </div>
        <div className="divide-y divide-hair">
          {rows.map((r) => (
            <div key={r.time} className="flex items-center gap-3 py-2.5">
              <span className="w-10 shrink-0 text-[12px] tabular-nums text-ash">{r.time}</span>
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-semibold text-white ${r.tone}`}>{r.staff}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-coal">{r.customer}</div>
                <div className="truncate text-[11.5px] text-ash">{r.service}</div>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${STATUS[r.status]}`}>{r.status}</span>
            </div>
          ))}
        </div>
      </div>

      {/* footer strip */}
      <div className="flex items-center justify-between border-t border-hair bg-mist px-4 py-2.5">
        <span className="flex items-center gap-1.5 text-[11.5px] text-emer-ink">
          <Check className="h-3.5 w-3.5" /> Synced in real time
        </span>
        <span className="text-[11.5px] text-ash">3 branches · 1 business</span>
      </div>
    </div>
  );
}
