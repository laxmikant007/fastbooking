import { Request } from "express";
import { BranchModel, CustomerModel, AppointmentModel } from "@/models";
import { AppointmentStatus } from "@/constants/enums";
import { scopeFilter } from "@/utils/scopedQuery";

/** Aggregate KPI counts for the dashboard, scoped to the requester and optional date/branch filters. */
export async function getDashboard(req: Request, opts: { from?: Date; to?: Date; branchId?: string } = {}) {
  const apptScope = scopeFilter(AppointmentModel, req) as Record<string, unknown>;
  if (opts.branchId) apptScope.branchId = opts.branchId;
  const dated = { ...apptScope, ...(opts.from || opts.to ? { start: { ...(opts.from ? { $gte: opts.from } : {}), ...(opts.to ? { $lte: opts.to } : {}) } } : {}) };

  const [branches, customers, total, completed, cancelled, revenueAgg, pendingPayments, upcoming] = await Promise.all([
    BranchModel.countDocuments(scopeFilter(BranchModel, req)),
    CustomerModel.countDocuments(scopeFilter(CustomerModel, req)),
    AppointmentModel.countDocuments(dated),
    AppointmentModel.countDocuments({ ...dated, status: AppointmentStatus.COMPLETED }),
    AppointmentModel.countDocuments({ ...dated, status: AppointmentStatus.CANCELLED }),
    AppointmentModel.aggregate([{ $match: dated }, { $group: { _id: null, revenue: { $sum: "$amountPaid" } } }]),
    AppointmentModel.countDocuments({ ...apptScope, $expr: { $gt: ["$totalPrice", "$amountPaid"] }, status: { $ne: AppointmentStatus.CANCELLED } }),
    AppointmentModel.find({ ...apptScope, start: { $gte: new Date() }, status: AppointmentStatus.CONFIRMED })
      .sort({ start: 1 }).limit(10)
      .populate<{ customerId: { name?: string; email?: string } | null }>({ path: "customerId", select: "name email" })
      .lean(),
  ]);

  const upcomingAppointments = upcoming.map((a) => ({
    _id: a._id,
    start: a.start,
    status: a.status,
    totalPrice: a.totalPrice,
    customerName: a.customerId?.name ?? null,
    customerEmail: a.customerId?.email ?? null,
  }));

  return {
    branches, customers,
    appointments: total, completed, cancelled,
    revenue: revenueAgg[0]?.revenue ?? 0,
    pendingPayments,
    upcomingAppointments,
  };
}

/** Per-day appointments + revenue for the last `days` days, with deltas vs the previous window. */
export async function getTrends(req: Request, days: number) {
  const scope = scopeFilter(AppointmentModel, req) as Record<string, unknown>;
  const now = new Date();
  const start = new Date(now);
  start.setUTCDate(start.getUTCDate() - days * 2 + 1);
  start.setUTCHours(0, 0, 0, 0);

  const rows: { _id: string; appointments: number; revenue: number }[] = await AppointmentModel.aggregate([
    { $match: { ...scope, status: { $ne: AppointmentStatus.CANCELLED }, start: { $gte: start } } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$start", timezone: "UTC" } }, appointments: { $sum: 1 }, revenue: { $sum: "$amountPaid" } } },
  ]);
  const map = new Map(rows.map((r) => [r._id, r]));

  const series: { date: string; appointments: number; revenue: number }[] = [];
  let curA = 0, curR = 0, prevA = 0, prevR = 0;
  for (let i = days * 2 - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const row = map.get(key) ?? { appointments: 0, revenue: 0 };
    if (i < days) { series.push({ date: key, appointments: row.appointments, revenue: row.revenue }); curA += row.appointments; curR += row.revenue; }
    else { prevA += row.appointments; prevR += row.revenue; }
  }
  const pct = (c: number, p: number) => (p === 0 ? (c > 0 ? 100 : 0) : Math.round(((c - p) / p) * 100));
  return {
    days,
    series,
    deltas: {
      appointments: { current: curA, previous: prevA, pct: pct(curA, prevA) },
      revenue: { current: curR, previous: prevR, pct: pct(curR, prevR) },
    },
  };
}
