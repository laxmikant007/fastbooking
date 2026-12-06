import { Types } from "mongoose";
import { PackageModel, PurchasedPackageModel } from "@/models";
import { ApiError } from "@/utils/apiError";

/** Buy a package: snapshots sessions + validity onto a PurchasedPackage. */
export async function purchasePackage(packageId: string, customerId: string) {
  const pkg = await PackageModel.findById(packageId).lean();
  if (!pkg) throw ApiError.notFound("Package not found");
  const expiresAt = new Date(Date.now() + (pkg.validityDays ?? 365) * 86_400_000);
  return PurchasedPackageModel.create({
    businessId: pkg.businessId, packageId: pkg._id, customerId: new Types.ObjectId(customerId),
    remainingSessions: pkg.totalSessions, expiresAt,
  });
}

/**
 * Redeem one session. The atomic findOneAndUpdate guard (remainingSessions > 0 AND not expired) makes
 * concurrent or excessive redemption impossible: only one writer can decrement the last session.
 */
export async function redeemPackage(purchasedId: string, appointmentId?: string) {
  const updated = await PurchasedPackageModel.findOneAndUpdate(
    { _id: purchasedId, remainingSessions: { $gt: 0 }, expiresAt: { $gt: new Date() } },
    { $inc: { remainingSessions: -1 }, $push: { redemptions: { appointmentId: appointmentId ? new Types.ObjectId(appointmentId) : undefined, at: new Date() } } },
    { new: true },
  );
  if (!updated) throw ApiError.conflict("No remaining sessions or package expired");
  return updated;
}
