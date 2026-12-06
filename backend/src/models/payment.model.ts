import { Schema, model, Types, InferSchemaType } from "mongoose";
import { PaymentStatus, PaymentType, PaymentProviderName } from "@/constants/enums";

const paymentSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true },
    appointmentId: { type: Schema.Types.ObjectId, ref: "Appointment" },
    // The reservation group this payment confirms (webhook resolves booking.confirm via this).
    groupId: { type: String, index: true },
    reservationId: { type: Schema.Types.ObjectId, ref: "Reservation" },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer" },
    provider: { type: String, enum: Object.values(PaymentProviderName), required: true },
    providerRef: { type: String }, // payment intent / order id
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    type: { type: String, enum: Object.values(PaymentType), default: PaymentType.FULL },
    status: { type: String, enum: Object.values(PaymentStatus), default: PaymentStatus.CREATED },
    refundedAmount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

paymentSchema.index({ appointmentId: 1 });
paymentSchema.index({ provider: 1, providerRef: 1 });

export type Payment = InferSchemaType<typeof paymentSchema> & { _id: Types.ObjectId };
export const PaymentModel = model("Payment", paymentSchema);
