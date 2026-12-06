import { Schema, model, Types, InferSchemaType } from "mongoose";

const businessSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    contactEmail: { type: String },
    photoUrl: { type: String }, // hotel cover image
    contactPhone: { type: String },
    // Hotel marketplace display data (additive; empty for non-hotel tenants).
    city: { type: String },
    description: { type: String },
    rating: { type: Number }, // guest rating 0–5
    reviewCount: { type: Number, default: 0 },
    starCategory: { type: Number }, // hotel star class 1–5
    propertyType: { type: String }, // e.g. "Hotel", "Resort", "Boutique"
    amenities: { type: [String], default: [] },
    images: { type: [String], default: [] }, // gallery
    policies: {
      checkIn: { type: String, default: "2:00 PM" },
      checkOut: { type: String, default: "11:00 AM" },
      cancellation: { type: String },
    },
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
