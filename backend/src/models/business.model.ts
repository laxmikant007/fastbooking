import { Schema, model, Types, InferSchemaType } from "mongoose";

const businessSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    contactEmail: { type: String },
    photoUrl: { type: String }, // hotel cover image
    contactPhone: { type: String },
    isActive: { type: Boolean, default: true },
    settings: {
      cancellationWindowHours: { type: Number, default: 24 },
      cancellationFeePercent: { type: Number, default: 0 },
      rescheduleWindowHours: { type: Number, default: 12 },
    },
  },
  { timestamps: true },
);

export type Business = InferSchemaType<typeof businessSchema> & { _id: Types.ObjectId };
export const BusinessModel = model("Business", businessSchema);
