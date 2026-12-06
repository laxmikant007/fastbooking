import { Schema, model, Types, InferSchemaType } from "mongoose";

/** A sellable package / membership template. */
const packageSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true, index: true },
    name: { type: String, required: true },
    kind: { type: String, enum: ["PACKAGE", "MEMBERSHIP"], default: "PACKAGE" },
    serviceIds: { type: [Schema.Types.ObjectId], ref: "Service", default: [] },
    totalSessions: { type: Number, default: 0 }, // 0 = unlimited within validity
    price: { type: Number, required: true },
    discountPercent: { type: Number, default: 0 },
    validityDays: { type: Number, default: 365 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export type Package = InferSchemaType<typeof packageSchema> & { _id: Types.ObjectId };
export const PackageModel = model("Package", packageSchema);

const redemptionSchema = new Schema(
  { appointmentId: { type: Schema.Types.ObjectId, ref: "Appointment" }, at: { type: Date, default: () => new Date() } },
  { _id: false },
);

/** A customer's purchased package instance; redemptions decrement remainingSessions. */
const purchasedPackageSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true, index: true },
    packageId: { type: Schema.Types.ObjectId, ref: "Package", required: true },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
    remainingSessions: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
    redemptions: { type: [redemptionSchema], default: [] },
  },
  { timestamps: true },
);
export type PurchasedPackage = InferSchemaType<typeof purchasedPackageSchema> & { _id: Types.ObjectId };
export const PurchasedPackageModel = model("PurchasedPackage", purchasedPackageSchema);
