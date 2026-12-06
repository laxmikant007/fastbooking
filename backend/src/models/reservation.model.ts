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
    // Optional: slot/appointment bookings carry an employee; hotel-stay holds are keyed on room-type inventory instead.
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee" },
    resourceIds: { type: [Schema.Types.ObjectId], ref: "Resource", default: [] },
    serviceIds: { type: [Schema.Types.ObjectId], ref: "Service", default: [] },
    rooms: { type: Number, default: 1 }, // hotel stays: number of room units held
    guests: { type: Number, default: 1 },
    slotStart: { type: Date, required: true },
    slotEnd: { type: Date, required: true },
    status: { type: String, enum: Object.values(ReservationStatus), default: ReservationStatus.HELD },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// Employee double-book guard — only enforced for reservations that actually have an employee (slot bookings).
reservationSchema.index({ employeeId: 1, slotStart: 1 }, { unique: true, partialFilterExpression: { employeeId: { $exists: true } } });
reservationSchema.index(
  { resourceIds: 1, slotStart: 1 },
  { unique: true, partialFilterExpression: { "resourceIds.0": { $exists: true } } },
);
reservationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type Reservation = InferSchemaType<typeof reservationSchema> & { _id: Types.ObjectId };
export const ReservationModel = model("Reservation", reservationSchema);
