import { Schema, model, Types, InferSchemaType } from "mongoose";

const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    businessId: { type: Schema.Types.ObjectId, ref: "Business" },
    type: { type: String, required: true }, // booking.confirmed, appointment.reminder, payment.updated, ...
    title: { type: String, required: true },
    body: { type: String },
    payload: { type: Schema.Types.Mixed, default: {} },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, read: 1 });

export type Notification = InferSchemaType<typeof notificationSchema> & { _id: Types.ObjectId };
export const NotificationModel = model("Notification", notificationSchema);
