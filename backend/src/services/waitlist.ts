import { Types } from "mongoose";
import { WaitlistModel, CustomerModel } from "@/models";
import { notify } from "@/services/notify";

export async function joinWaitlist(input: {
  businessId: string; branchId: string; serviceId: string; customerId: string; preferredFrom: Date; preferredTo: Date;
}) {
  return WaitlistModel.create({
    businessId: new Types.ObjectId(input.businessId), branchId: new Types.ObjectId(input.branchId),
    serviceId: new Types.ObjectId(input.serviceId), customerId: new Types.ObjectId(input.customerId),
    preferredFrom: input.preferredFrom, preferredTo: input.preferredTo, status: "WAITING",
  });
}

/**
 * On a cancellation, notify the first waiting customer for the freed (branch, service) — exactly once,
 * marking them NOTIFIED so no duplicate booking/notification occurs.
 */
export async function notifyOnCancel(branchId: unknown, serviceIds: unknown[]) {
  const entry = await WaitlistModel.findOneAndUpdate(
    { branchId, serviceId: { $in: serviceIds }, status: "WAITING" },
    { $set: { status: "NOTIFIED", notifiedAt: new Date() } },
    { new: true, sort: { createdAt: 1 } },
  );
  if (!entry) return null;
  const customer = await CustomerModel.findById(entry.customerId).lean();
  if (customer?.userId) {
    await notify({ userId: customer.userId, businessId: entry.businessId, type: "waitlist.slot_open", title: "A slot just opened", payload: { waitlistId: String(entry._id) } });
  }
  return entry;
}
