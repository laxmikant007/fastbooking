"use client";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { IndianRupee, CalendarCheck, Users, Building2, Wallet, PercentCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { getSocket, joinRooms } from "@/lib/socket";
import { StatusPill, Card } from "@/components/ui";
import { Donut } from "@/components/charts";

interface Dashboard {
  branches: number; customers: number; appointments: number; completed: number; cancelled: number;
  revenue: number; pendingPayments: number;
  upcomingAppointments: { _id: string; start: string; status: string; totalPrice: number }[];
}

function Kpi({ icon: Icon, label, value, hint }: { icon: typeof IndianRupee; label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-2xl border border-hair bg-white p-5 shadow-hair">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium uppercase tracking-wide text-ash">{label}</span>
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/10"><Icon className="h-4 w-4 text-brand" /></span>
      </div>
      <div className="mt-3 text-[28px] font-semibold tracking-tight text-coal">{value}</div>
      {hint && <div className="mt-1 text-[12px] text-ash">{hint}</div>}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, refetch } = useQuery({ queryKey: ["dashboard"], queryFn: () => api.get<Dashboard>("/dashboard") });

  useEffect(() => {
    if (!user?.businessId) return;
    joinRooms({ businessId: user.businessId });
    const s = getSocket();
    const onAppt = () => refetch();
    s.on("appointment", onAppt);
    return () => { s.off("appointment", onAppt); };
  }, [user, refetch]);

  const d = data;
  const other = Math.max(0, (d?.appointments ?? 0) - (d?.completed ?? 0) - (d?.cancelled ?? 0));
  const rate = d?.appointments ? Math.round(((d.completed ?? 0) / d.appointments) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={IndianRupee} label="Revenue" value={`₹${(d?.revenue ?? 0).toLocaleString()}`} hint="Collected to date" />
        <Kpi icon={CalendarCheck} label="Appointments" value={d?.appointments ?? 0} hint={`${d?.completed ?? 0} completed · ${d?.cancelled ?? 0} cancelled`} />
        <Kpi icon={Users} label="Customers" value={d?.customers ?? 0} />
        <Kpi icon={Building2} label="Branches" value={d?.branches ?? 0} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Card className="p-6">
          <h2 className="mb-4 text-[15px] font-semibold text-coal">Appointment status</h2>
          <Donut
            segments={[
              { label: "Completed", value: d?.completed ?? 0, color: "#059669" },
              { label: "Cancelled", value: d?.cancelled ?? 0, color: "#DC2626" },
              { label: "Scheduled & other", value: other, color: "#1463E8" },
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
        <h2 className="mb-3 text-[15px] font-semibold text-coal">Upcoming appointments</h2>
        {!d?.upcomingAppointments?.length && <p className="text-[14px] text-ash">No upcoming appointments.</p>}
        <div className="divide-y divide-hair">
          {d?.upcomingAppointments?.map((a) => (
            <div key={a._id} className="flex items-center justify-between py-3 text-[14px]">
              <span className="text-coal">{new Date(a.start).toLocaleString()}</span>
              <span className="flex items-center gap-3"><span className="tabular-nums text-ash">₹{a.totalPrice}</span><StatusPill status={a.status} /></span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
