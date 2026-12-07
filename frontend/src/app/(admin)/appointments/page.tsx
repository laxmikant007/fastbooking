"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { api } from "@/lib/api";
import { Card, StatusPill, Button, Select } from "@/components/ui";
import { BookingDetailsModal } from "@/components/admin/BookingDetailsModal";

interface Appt { _id: string; start: string; end: string; status: string; totalPrice: number; amountPaid: number }
interface Page { data: Appt[]; total: number; page: number; pageSize: number }

const STATUSES = ["", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW", "PENDING"];

export default function AppointmentsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const { data, refetch } = useQuery({ queryKey: ["appts", page, status], queryFn: () => api.get<Page>(`/appointments?page=${page}&pageSize=15${status ? `&status=${status}` : ""}`) });

  async function cancel(id: string) {
    await api.post(`/bookings/${id}/cancel`, {});
    refetch();
  }

  const pages = data ? Math.ceil(data.total / data.pageSize) : 1;

  return (
    <div>
      <div className="mb-5 flex items-center justify-end">
        <div className="w-48"><Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          {STATUSES.map((s) => <option key={s} value={s}>{s || "All statuses"}</option>)}
        </Select></div>
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-mute">
              <tr className="border-b border-line"><th className="py-2">When</th><th>Status</th><th>Total</th><th>Paid</th><th></th></tr>
            </thead>
            <tbody>
              {data?.data.map((a) => (
                <tr key={a._id} className="border-b border-line/50">
                  <td className="py-2">{new Date(a.start).toLocaleString()}</td>
                  <td><StatusPill status={a.status} /></td>
                  <td>₹{a.totalPrice}</td>
                  <td>₹{a.amountPaid}</td>
                  <td className="text-right">
                    <span className="inline-flex items-center gap-3">
                      <button onClick={() => setSelected(a._id)} title="View details" className="text-ash transition hover:text-brand"><Eye className="h-4 w-4" /></button>
                      {a.status !== "CANCELLED" && <button onClick={() => cancel(a._id)} className="text-xs text-red-600 hover:underline">Cancel</button>}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between text-sm text-mute">
          <span>{data?.total ?? 0} total</span>
          <div className="flex gap-2">
            <Button variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
            <span className="px-2 py-2">{page} / {pages || 1}</span>
            <Button variant="ghost" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      </Card>
      {selected && <BookingDetailsModal apptId={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
