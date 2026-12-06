import { Schema, model, Types, InferSchemaType } from "mongoose";

const waitlistSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true },
    branchId: { type: Schema.Types.ObjectId, ref: "Branch", required: true },
    serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    preferredFrom: { type: Date, required: true },
    preferredTo: { type: Date, required: true },
    status: { type: String, enum: ["WAITING", "NOTIFIED", "BOOKED", "EXPIRED"], default: "WAITING" },
    notifiedAt: { type: Date },
  },
  { timestamps: true },
);

waitlistSchema.index({ businessId: 1, branchId: 1, serviceId: 1, status: 1 });

export type Waitlist = InferSchemaType<typeof waitlistSchema> & { _id: Types.ObjectId };
export const WaitlistModel = model("Waitlist", waitlistSchema);
