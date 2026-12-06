"use client";
import { useQuery } from "@tanstack/react-query";
import { api, API_URL, getToken } from "@/lib/api";
import { Card, Button } from "@/components/ui";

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

export default function ReportsPage() {
  const revenue = useQuery({ queryKey: ["rep-rev"], queryFn: () => api.get<RevenueRow[]>("/reports/revenue") });
  const services = useQuery({ queryKey: ["rep-svc"], queryFn: () => api.get<ServiceRow[]>("/reports/service-popularity") });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Reports</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-medium">Revenue by branch</h2>
            <Button variant="ghost" onClick={() => downloadCsv("/reports/revenue?format=csv", "revenue.csv")}>CSV</Button>
          </div>
          <table className="w-full text-sm">
            <thead className="text-left text-mute"><tr className="border-b border-line"><th className="py-1">Branch</th><th>Revenue</th><th>Appts</th></tr></thead>
            <tbody>
              {revenue.data?.map((r) => <tr key={r.branchId} className="border-b border-line/40"><td className="py-1">{r.branchId.slice(-6)}</td><td>₹{r.revenue.toLocaleString()}</td><td>{r.appointments}</td></tr>)}
            </tbody>
          </table>
        </Card>
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-medium">Service popularity</h2>
            <Button variant="ghost" onClick={() => downloadCsv("/reports/service-popularity?format=csv", "services.csv")}>CSV</Button>
          </div>
          <table className="w-full text-sm">
            <thead className="text-left text-mute"><tr className="border-b border-line"><th className="py-1">Service</th><th>Bookings</th><th>Revenue</th></tr></thead>
            <tbody>
              {services.data?.slice(0, 10).map((r) => <tr key={r.serviceId} className="border-b border-line/40"><td className="py-1">{r.name}</td><td>{r.bookings}</td><td>₹{r.revenue.toLocaleString()}</td></tr>)}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}
