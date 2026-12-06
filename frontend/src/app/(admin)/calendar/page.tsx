"use client";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, Button, StatusPill } from "@/components/ui";

interface Appt { _id: string; start: string; end: string; status: string; totalPrice: number }

function startOfWeek(d: Date) {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7; // Monday=0
  x.setDate(x.getDate() - day);
  x.setHours(0, 0, 0, 0);
  return x;
}

export default function CalendarPage() {
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
  const { data, refetch } = useQuery({ queryKey: ["cal-appts"], queryFn: () => api.get<{ data: Appt[] }>("/appointments?pageSize=200&sortBy=start&sortDir=asc") });

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(anchor); d.setDate(d.getDate() + i); return d; }), [anchor]);
  const byDay = (d: Date) => (data?.data ?? []).filter((a) => { const s = new Date(a.start); return s.toDateString() === d.toDateString(); });

  async function reschedule(a: Appt) {
    const input = window.prompt("New start time (YYYY-MM-DDTHH:MM), backend validates conflicts:", a.start.slice(0, 16));
    if (!input) return;
    const start = new Date(input);
    const end = new Date(+start + (+new Date(a.end) - +new Date(a.start)));
    try {
      await api.post(`/bookings/${a._id}/reschedule`, { start, end });
      refetch();
    } catch (e) {
      alert(`Reschedule rejected: ${(e as Error).message}`); // e.g. slot taken (409) — validated on the server
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Calendar</h1>
        <div className="flex items-center gap-2 text-sm">
          <Button variant="ghost" onClick={() => setAnchor((a) => { const n = new Date(a); n.setDate(n.getDate() - 7); return n; })}>←</Button>
          <span className="text-mute">{anchor.toLocaleDateString()} – {days[6].toLocaleDateString()}</span>
          <Button variant="ghost" onClick={() => setAnchor((a) => { const n = new Date(a); n.setDate(n.getDate() + 7); return n; })}>→</Button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
        {days.map((d) => (
          <Card key={d.toISOString()} className="min-h-[160px] p-3">
            <div className="mb-2 text-xs font-medium text-mute">{d.toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}</div>
            <div className="space-y-1">
              {byDay(d).map((a) => (
                <button key={a._id} onClick={() => reschedule(a)} title="Click to reschedule"
                  className="block w-full rounded-lg border border-line bg-ink-700/60 px-2 py-1 text-left text-xs hover:border-acc/50">
                  <div className="font-medium">{new Date(a.start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
                  <StatusPill status={a.status} />
                </button>
              ))}
            </div>
          </Card>
        ))}
      </div>
      <p className="mt-4 text-xs text-mute">Click an appointment to reschedule — the server re-checks conflicts and rejects clashes (409).</p>
    </div>
  );
}
