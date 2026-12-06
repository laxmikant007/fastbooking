import { Types } from "mongoose";
import { AppointmentModel } from "@/models";
import { AppointmentStatus } from "@/constants/enums";

interface Range { businessId: string; from?: Date; to?: Date; branchId?: string }

function match(r: Range, extra: Record<string, unknown> = {}) {
  const m: Record<string, unknown> = { businessId: new Types.ObjectId(r.businessId), ...extra };
  if (r.branchId) m.branchId = new Types.ObjectId(r.branchId);
  if (r.from || r.to) m.start = { ...(r.from ? { $gte: r.from } : {}), ...(r.to ? { $lte: r.to } : {}) };
  return m;
}

/** Revenue (amount paid) grouped by branch. */
export async function revenueByBranch(r: Range) {
  return AppointmentModel.aggregate([
    { $match: match(r, { status: { $ne: AppointmentStatus.CANCELLED } }) },
    { $group: { _id: "$branchId", revenue: { $sum: "$amountPaid" }, appointments: { $sum: 1 } } },
    { $project: { _id: 0, branchId: "$_id", revenue: 1, appointments: 1 } },
  ]);
}

/** Most-booked services. */
export async function servicePopularity(r: Range) {
  return AppointmentModel.aggregate([
    { $match: match(r, { status: { $ne: AppointmentStatus.CANCELLED } }) },
    { $unwind: "$services" },
    { $group: { _id: "$services.serviceId", name: { $first: "$services.name" }, bookings: { $sum: 1 }, revenue: { $sum: "$services.price" } } },
    { $project: { _id: 0, serviceId: "$_id", name: 1, bookings: 1, revenue: 1 } },
    { $sort: { bookings: -1 } },
  ]);
}

/** Appointments + booked minutes per employee. */
export async function employeeUtilization(r: Range) {
  return AppointmentModel.aggregate([
    { $match: match(r, { status: { $ne: AppointmentStatus.CANCELLED } }) },
    { $group: { _id: "$employeeId", appointments: { $sum: 1 }, minutes: { $sum: { $divide: [{ $subtract: ["$end", "$start"] }, 60000] } } } },
    { $project: { _id: 0, employeeId: "$_id", appointments: 1, minutes: 1 } },
  ]);
}

/** Cancellation and completion rates. */
export async function completionRates(r: Range) {
  const rows = await AppointmentModel.aggregate([
    { $match: match(r) },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  const by = Object.fromEntries(rows.map((x) => [x._id, x.count]));
  const total = Object.values(by).reduce((s: number, n) => s + (n as number), 0);
  return { total, byStatus: by, cancellationRate: total ? (by[AppointmentStatus.CANCELLED] ?? 0) / total : 0, completionRate: total ? (by[AppointmentStatus.COMPLETED] ?? 0) / total : 0 };
}

/** Outstanding balances (totalPrice - amountPaid). */
export async function outstandingPayments(r: Range) {
  return AppointmentModel.aggregate([
    { $match: match(r, { status: { $ne: AppointmentStatus.CANCELLED }, $expr: { $gt: ["$totalPrice", "$amountPaid"] } }) },
    { $group: { _id: "$branchId", outstanding: { $sum: { $subtract: ["$totalPrice", "$amountPaid"] } }, count: { $sum: 1 } } },
    { $project: { _id: 0, branchId: "$_id", outstanding: 1, count: 1 } },
  ]);
}
