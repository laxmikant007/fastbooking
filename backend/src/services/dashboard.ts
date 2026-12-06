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
    AppointmentModel.find({ ...apptScope, start: { $gte: new Date() }, status: AppointmentStatus.CONFIRMED }).sort({ start: 1 }).limit(10).lean(),
  ]);

  return {
    branches, customers,
    appointments: total, completed, cancelled,
    revenue: revenueAgg[0]?.revenue ?? 0,
    pendingPayments,
    upcomingAppointments: upcoming,
  };
}
