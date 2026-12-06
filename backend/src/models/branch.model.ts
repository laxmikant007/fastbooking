import { Schema, model, Types, InferSchemaType } from "mongoose";

/** One operating-hours row per weekday. Times are "HH:MM" in the branch timezone. */
const operatingHoursSchema = new Schema(
  {
    weekday: { type: Number, min: 0, max: 6, required: true },
    open: { type: String, default: "09:00" },
    close: { type: String, default: "18:00" },
    isClosed: { type: Boolean, default: false },
  },
  { _id: false },
);

const branchSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true, index: true },
    name: { type: String, required: true, trim: true },
    address: { type: String },
    contactPhone: { type: String },
    timezone: { type: String, default: "Asia/Kolkata" },
    operatingHours: { type: [operatingHoursSchema], default: [] },
    holidays: { type: [String], default: [] }, // ISO dates "YYYY-MM-DD" the branch is fully closed
    facilities: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type Branch = InferSchemaType<typeof branchSchema> & { _id: Types.ObjectId };
export const BranchModel = model("Branch", branchSchema);
