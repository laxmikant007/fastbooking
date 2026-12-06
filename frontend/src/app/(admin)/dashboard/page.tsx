"use client";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { getSocket, joinRooms } from "@/lib/socket";
import { Stat, StatusPill, Card } from "@/components/ui";

interface Dashboard {
  branches: number; customers: number; appointments: number; completed: number; cancelled: number;
  revenue: number; pendingPayments: number;
  upcomingAppointments: { _id: string; start: string; status: string; totalPrice: number }[];
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [live, setLive] = useState(false);
  const { data, refetch } = useQuery({ queryKey: ["dashboard"], queryFn: () => api.get<Dashboard>("/dashboard") });

  useEffect(() => {
    if (!user?.businessId) return;
    joinRooms({ businessId: user.businessId });
    const s = getSocket();
    const onConnect = () => setLive(true);
    const onAppt = () => refetch();
    s.on("connect", onConnect);
    s.on("appointment", onAppt);
    if (s.connected) setLive(true);
    return () => { s.off("connect", onConnect); s.off("appointment", onAppt); };
  }, [user, refetch]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Overview</h1>
        <span className={`pill ${live ? "bg-acc/15 text-acc" : "bg-slate-500/20 text-slate-300"}`}>
          {live ? "● Live" : "○ Offline"}
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Revenue" value={`₹${(data?.revenue ?? 0).toLocaleString()}`} />
        <Stat label="Appointments" value={data?.appointments ?? 0} hint={`${data?.completed ?? 0} completed · ${data?.cancelled ?? 0} cancelled`} />
        <Stat label="Customers" value={data?.customers ?? 0} />
        <Stat label="Branches" value={data?.branches ?? 0} />
        <Stat label="Pending payments" value={data?.pendingPayments ?? 0} />
        <Stat label="Completed" value={data?.completed ?? 0} />
        <Stat label="Cancelled" value={data?.cancelled ?? 0} />
        <Stat label="Completion rate" value={`${data?.appointments ? Math.round(((data.completed ?? 0) / data.appointments) * 100) : 0}%`} />
      </div>

      <Card className="mt-6">
        <h2 className="mb-3 text-lg font-medium">Upcoming appointments</h2>
        {!data?.upcomingAppointments?.length && <p className="text-sm text-mute">No upcoming appointments.</p>}
        <div className="divide-y divide-line">
          {data?.upcomingAppointments?.map((a) => (
            <div key={a._id} className="flex items-center justify-between py-2 text-sm">
              <span>{new Date(a.start).toLocaleString()}</span>
              <span className="flex items-center gap-3"><span className="text-mute">₹{a.totalPrice}</span><StatusPill status={a.status} /></span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
