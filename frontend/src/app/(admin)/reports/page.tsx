"use client";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { api, API_URL, getToken } from "@/lib/api";
import { Card, Button } from "@/components/ui";
import { Bars } from "@/components/charts";

interface RevenueRow { branchId: string; revenue: number; appointments: number }
interface ServiceRow { serviceId: string; name: string; bookings: number; revenue: number }

async function downloadCsv(path: string, filename: string) {
  const res = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
const CsvBtn = ({ onClick }: { onClick: () => void }) => (
  <Button variant="ghost" onClick={onClick} className="gap-1.5 text-[13px]"><Download className="h-4 w-4" /> CSV</Button>
);

export default function ReportsPage() {
  const revenue = useQuery({ queryKey: ["rep-rev"], queryFn: () => api.get<RevenueRow[]>("/reports/revenue") });
  const services = useQuery({ queryKey: ["rep-svc"], queryFn: () => api.get<ServiceRow[]>("/reports/service-popularity") });

  const revBars = (revenue.data ?? []).map((r, i) => ({ label: `Branch ${i + 1}`, value: r.revenue }));
  const topServices = (services.data ?? []).slice(0, 8);

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-coal">Revenue by branch</h2>
          <CsvBtn onClick={() => downloadCsv("/reports/revenue?format=csv", "revenue.csv")} />
        </div>
        {revBars.length ? <Bars data={revBars} /> : <p className="text-[14px] text-ash">No revenue yet.</p>}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-coal">Branch detail</h2>
          </div>
          <table className="w-full text-[13.5px]">
            <thead className="text-left text-ash"><tr className="border-b border-hair"><th className="pb-2 font-medium">Branch</th><th className="pb-2 font-medium">Revenue</th><th className="pb-2 font-medium">Appts</th></tr></thead>
            <tbody>
              {revenue.data?.map((r, i) => (
                <tr key={r.branchId} className="border-b border-hair/60"><td className="py-2 text-coal">Branch {i + 1}</td><td className="tabular-nums text-coal">₹{r.revenue.toLocaleString()}</td><td className="tabular-nums text-ash">{r.appointments}</td></tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-coal">Service popularity</h2>
            <CsvBtn onClick={() => downloadCsv("/reports/service-popularity?format=csv", "services.csv")} />
          </div>
          <div className="space-y-2.5">
            {topServices.map((s) => {
              const max = Math.max(1, ...topServices.map((x) => x.bookings));
              return (
                <div key={s.serviceId}>
                  <div className="mb-1 flex items-center justify-between text-[13px]"><span className="truncate text-coal">{s.name}</span><span className="tabular-nums text-ash">{s.bookings}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-mist"><div className="h-full rounded-full bg-brand" style={{ width: `${(s.bookings / max) * 100}%` }} /></div>
                </div>
              );
            })}
            {!topServices.length && <p className="text-[14px] text-ash">No data yet.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}
