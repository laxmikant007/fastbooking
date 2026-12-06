import { Schema, model, Types, InferSchemaType } from "mongoose";
import { ReservationStatus } from "@/constants/enums";

/**
 * A temporary hold on an (employee, slot) and optional resources. Three guarantees:
 *  - unique {employeeId, slotStart}        → DB-level no-double-book for a provider
 *  - unique partial {resourceIds, slotStart} → DB-level no-double-book for a shared resource
 *  - TTL {expiresAt}                        → abandoned holds auto-release the slot
 * Converted to an Appointment (and deleted) on payment confirmation.
 */
const reservationSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true },
    branchId: { type: Schema.Types.ObjectId, ref: "Branch", required: true },
    groupId: { type: String, index: true }, // links multi-service items of one booking
    totalPrice: { type: Number, default: 0 },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer" },
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    resourceIds: { type: [Schema.Types.ObjectId], ref: "Resource", default: [] },
    serviceIds: { type: [Schema.Types.ObjectId], ref: "Service", default: [] },
    slotStart: { type: Date, required: true },
    slotEnd: { type: Date, required: true },
    status: { type: String, enum: Object.values(ReservationStatus), default: ReservationStatus.HELD },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

reservationSchema.index({ employeeId: 1, slotStart: 1 }, { unique: true });
reservationSchema.index(
  { resourceIds: 1, slotStart: 1 },
  { unique: true, partialFilterExpression: { "resourceIds.0": { $exists: true } } },
);
reservationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type Reservation = InferSchemaType<typeof reservationSchema> & { _id: Types.ObjectId };
export const ReservationModel = model("Reservation", reservationSchema);
