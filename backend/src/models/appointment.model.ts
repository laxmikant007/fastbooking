import { Schema, model, Types, InferSchemaType } from "mongoose";
import { AppointmentStatus } from "@/constants/enums";

const bookedServiceSchema = new Schema(
  { serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true }, name: String, price: Number, durationMin: Number },
  { _id: false },
);

const appointmentSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true },
    branchId: { type: Schema.Types.ObjectId, ref: "Branch", required: true },
    groupId: { type: String, index: true }, // links multi-service appointments booked together
    customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    // Optional: slot/appointment bookings carry an employee; hotel stays are keyed on room-type inventory.
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee" },
    resourceIds: { type: [Schema.Types.ObjectId], ref: "Resource", default: [] },
    services: { type: [bookedServiceSchema], default: [] },
    rooms: { type: Number, default: 1 },
    guests: { type: Number, default: 1 },
    start: { type: Date, required: true },
    end: { type: Date, required: true },
    totalPrice: { type: Number, required: true },
    amountPaid: { type: Number, default: 0 },
    status: { type: String, enum: Object.values(AppointmentStatus), default: AppointmentStatus.PENDING },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },
    source: { type: String, enum: ["public", "staff"], default: "public" },
  },
  { timestamps: true },
);

appointmentSchema.index({ businessId: 1, branchId: 1, start: 1 });
appointmentSchema.index({ employeeId: 1, start: 1 });

export type Appointment = InferSchemaType<typeof appointmentSchema> & { _id: Types.ObjectId };
export const AppointmentModel = model("Appointment", appointmentSchema);
