"use client";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { api } from "@/lib/api";
import { Card, Button, StatusPill } from "@/components/ui";
import { BookingDetailsModal } from "@/components/admin/BookingDetailsModal";

interface CalAppt {
  _id: string; start: string; end: string; status: string; totalPrice: number;
  rooms?: number; guests?: number; guest?: string | null; room?: string | null;
}

function startOfWeek(d: Date) {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7; // Monday = 0
  x.setDate(x.getDate() - day);
  x.setHours(0, 0, 0, 0);
  return x;
}
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function CalendarPage() {
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
  const [selected, setSelected] = useState<string | null>(null);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(anchor); d.setDate(d.getDate() + i); return d; }), [anchor]);
  const weekEnd = useMemo(() => { const d = new Date(anchor); d.setDate(d.getDate() + 7); return d; }, [anchor]);

  const { data } = useQuery({
    queryKey: ["cal", anchor.toISOString()],
    queryFn: () => api.get<CalAppt[]>(`/appointments/calendar?from=${anchor.toISOString()}&to=${weekEnd.toISOString()}`),
  });

  // A stay occupies day d for each night from check-in up to (but not including) check-out.
  const forDay = (d: Date) => {
    const day = ymd(d);
    return (data ?? []).filter((a) => a.start.slice(0, 10) <= day && day < a.end.slice(0, 10));
  };

  return (
    <div>
      <div className="mb-5 flex items-center justify-end">
        <div className="flex items-center gap-2 text-sm">
          <Button variant="ghost" onClick={() => setAnchor((a) => { const n = new Date(a); n.setDate(n.getDate() - 7); return n; })}>←</Button>
          <span className="text-mute">{anchor.toLocaleDateString()} – {days[6].toLocaleDateString()}</span>
          <Button variant="ghost" onClick={() => setAnchor((a) => { const n = new Date(a); n.setDate(n.getDate() + 7); return n; })}>→</Button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
        {days.map((d) => {
          const items = forDay(d);
          return (
            <Card key={d.toISOString()} className="min-h-[160px] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-ash">{d.toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}</span>
                {items.length > 0 && <span className="rounded-full bg-brand/10 px-1.5 text-[10px] font-semibold text-brand">{items.length}</span>}
              </div>
              <div className="space-y-1.5">
                {items.map((a) => {
                  const checkIn = a.start.slice(0, 10) === ymd(d);
                  return (
                    <div key={a._id} className="rounded-lg border border-hair bg-mist/60 px-2 py-1.5 text-[11.5px]">
                      <div className="flex items-start justify-between gap-1">
                        <div className="truncate font-medium text-coal">{a.guest || "Guest"}</div>
                        <button onClick={() => setSelected(a._id)} title="View details" className="shrink-0 rounded p-0.5 text-ash transition hover:bg-brand/10 hover:text-brand"><Eye className="h-3.5 w-3.5" /></button>
                      </div>
                      {a.room && <div className="truncate text-[10.5px] text-ash">{a.room}</div>}
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        {checkIn && <span className="rounded bg-emerald-50 px-1 text-[9.5px] font-medium text-emerald-700">Check-in</span>}
                        <StatusPill status={a.status} />
                      </div>
                    </div>
                  );
                })}
                {items.length === 0 && <div className="pt-6 text-center text-[11px] text-ash/60">—</div>}
              </div>
            </Card>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-ash">Each stay shows on every night it occupies — green = check-in day. Tap the eye icon for full details.</p>
      {selected && <BookingDetailsModal apptId={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
