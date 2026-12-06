"use client";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { IndianRupee, CalendarCheck, Users, Building2, Wallet, PercentCircle, ArrowUpRight, ArrowDownRight } from "lucide-react";
import clsx from "clsx";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { getSocket, joinRooms } from "@/lib/socket";
import { StatusPill, Card } from "@/components/ui";
import { Donut, AreaLine, Sparkline } from "@/components/charts";
import { DashboardSkeleton } from "@/components/skeleton";

interface Dashboard {
  branches: number; customers: number; appointments: number; completed: number; cancelled: number;
  revenue: number; pendingPayments: number;
  upcomingAppointments: { _id: string; start: string; status: string; totalPrice: number; customerName?: string | null; customerEmail?: string | null }[];
}
interface Trends {
  days: number;
  series: { date: string; appointments: number; revenue: number }[];
  deltas: { appointments: { pct: number }; revenue: { pct: number } };
}
const shortDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });

function Delta({ pct }: { pct: number }) {
  if (pct === 0) return <span className="text-[11px] text-ash">—</span>;
  const up = pct > 0;
  return (
    <span className={clsx("inline-flex items-center gap-0.5 text-[11px] font-medium", up ? "text-emerald-600" : "text-red-600")}>
      {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}{Math.abs(pct)}% <span className="font-normal text-ash">vs prev</span>
    </span>
  );
}

function Kpi({ icon: Icon, label, value, hint, spark, delta }: {
  icon: typeof IndianRupee; label: string; value: string | number; hint?: string; spark?: number[]; delta?: number;
}) {
  return (
    <div className="rounded-2xl border border-hair bg-white p-5 shadow-hair">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium uppercase tracking-wide text-ash">{label}</span>
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/10"><Icon className="h-4 w-4 text-brand" /></span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <div>
          <div className="text-[28px] font-semibold leading-none tracking-tight text-coal">{value}</div>
          {delta !== undefined ? <div className="mt-1.5"><Delta pct={delta} /></div> : hint && <div className="mt-1.5 text-[12px] text-ash">{hint}</div>}
        </div>
        {spark && spark.length > 1 && <Sparkline values={spark} />}
      </div>
    </div>
  );
}

const RANGES = [7, 30, 90];

export default function DashboardPage() {
  const { user } = useAuth();
  const [days, setDays] = useState(7);
  const { data, refetch, isLoading } = useQuery({ queryKey: ["dashboard"], queryFn: () => api.get<Dashboard>("/dashboard") });
  const trends = useQuery({ queryKey: ["dash-trends", days], queryFn: () => api.get<Trends>(`/dashboard/trends?days=${days}`) });

  useEffect(() => {
    if (!user?.businessId) return;
    joinRooms({ businessId: user.businessId });
    const s = getSocket();
    const onAppt = () => { refetch(); trends.refetch(); };
    s.on("appointment", onAppt);
    return () => { s.off("appointment", onAppt); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, refetch]);

  if (isLoading) return <DashboardSkeleton />;

  const d = data;
  const other = Math.max(0, (d?.appointments ?? 0) - (d?.completed ?? 0) - (d?.cancelled ?? 0));
  const rate = d?.appointments ? Math.round(((d.completed ?? 0) / d.appointments) * 100) : 0;
  const t = trends.data;
  const apptSeries = (t?.series ?? []).map((s) => ({ label: shortDate(s.date), value: s.appointments }));
  const revSeries = (t?.series ?? []).map((s) => ({ label: shortDate(s.date), value: s.revenue }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-end">
        <div className="inline-flex rounded-xl border border-hair bg-white p-0.5 text-[13px]">
          {RANGES.map((r) => (
            <button key={r} onClick={() => setDays(r)} className={clsx("rounded-lg px-3 py-1.5 font-medium transition", days === r ? "bg-brand text-white" : "text-ash hover:text-coal")}>{r} days</button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={IndianRupee} label="Revenue" value={`₹${(d?.revenue ?? 0).toLocaleString()}`} spark={revSeries.map((s) => s.value)} delta={t?.deltas.revenue.pct} />
        <Kpi icon={CalendarCheck} label="Appointments" value={d?.appointments ?? 0} spark={apptSeries.map((s) => s.value)} delta={t?.deltas.appointments.pct} />
        <Kpi icon={Users} label="Customers" value={d?.customers ?? 0} hint="Across all branches" />
        <Kpi icon={Building2} label="Branches" value={d?.branches ?? 0} hint="Active locations" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-coal">Appointments per day</h2>
          <p className="mb-3 text-[12.5px] text-ash">Scheduled over the last {days} days</p>
          {trends.isLoading ? <div className="h-[240px]"><DashboardSkeletonChart /></div> : <AreaLine data={apptSeries} />}
        </Card>
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-coal">Revenue per day</h2>
          <p className="mb-3 text-[12.5px] text-ash">Collected over the last {days} days</p>
          {trends.isLoading ? <div className="h-[240px]"><DashboardSkeletonChart /></div> : <AreaLine data={revSeries} color="#059669" prefix="₹" />}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Card className="p-6">
          <h2 className="mb-4 text-[15px] font-semibold text-coal">Appointment status</h2>
          <Donut
            segments={[
              { label: "Completed", value: d?.completed ?? 0, color: "#059669" },
              { label: "Cancelled", value: d?.cancelled ?? 0, color: "#DC2626" },
              { label: "Scheduled & other", value: other, color: "#1769F5" },
            ]}
            center={<div><div className="text-[22px] font-semibold text-coal">{d?.appointments ?? 0}</div><div className="text-[11px] text-ash">total</div></div>}
          />
        </Card>
        <div className="grid grid-cols-2 gap-4">
          <Kpi icon={Wallet} label="Pending payments" value={d?.pendingPayments ?? 0} />
          <Kpi icon={PercentCircle} label="Completion rate" value={`${rate}%`} />
          <Kpi icon={CalendarCheck} label="Completed" value={d?.completed ?? 0} />
          <Kpi icon={CalendarCheck} label="Cancelled" value={d?.cancelled ?? 0} />
        </div>
      </div>

      <Card className="p-6">
        <h2 className="mb-3 text-[15px] font-semibold text-coal">Upcoming bookings</h2>
        {!d?.upcomingAppointments?.length && <p className="text-[14px] text-ash">No upcoming bookings.</p>}
        <div className="divide-y divide-hair">
          {d?.upcomingAppointments?.map((a) => {
            const guest = a.customerName || a.customerEmail || "Guest";
            const initials = guest.slice(0, 2).toUpperCase();
            return (
              <div key={a._id} className="flex items-center justify-between py-3 text-[14px]">
                <span className="flex items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand/10 text-[11px] font-semibold text-brand">{initials}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-coal">{guest}</span>
                    <span className="block text-[12px] text-ash">{new Date(a.start).toLocaleString()}</span>
                  </span>
                </span>
                <span className="flex items-center gap-3"><span className="tabular-nums text-ash">₹{a.totalPrice}</span><StatusPill status={a.status} /></span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function DashboardSkeletonChart() {
  return <div className="relative h-full w-full overflow-hidden rounded-xl bg-mist"><div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/70 to-transparent" /></div>;
}
