import { Schema, model, Types, InferSchemaType } from "mongoose";
import { ResourceType } from "@/constants/enums";

export const serviceCategorySchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true, index: true },
    name: { type: String, required: true },
  },
  { timestamps: true },
);
export type ServiceCategory = InferSchemaType<typeof serviceCategorySchema> & { _id: Types.ObjectId };
export const ServiceCategoryModel = model("ServiceCategory", serviceCategorySchema);

/** Optional per-branch price override. */
const branchPricingSchema = new Schema(
  { branchId: { type: Schema.Types.ObjectId, ref: "Branch", required: true }, price: { type: Number, required: true } },
  { _id: false },
);

const serviceSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "ServiceCategory" },
    name: { type: String, required: true },
    photoUrl: { type: String }, // room photo
    basePrice: { type: Number, required: true },
    durationMin: { type: Number, required: true },
    prepTimeMin: { type: Number, default: 0 },
    cleanupTimeMin: { type: Number, default: 0 },
    requiredSkills: { type: [String], default: [] },
    requiredResourceTypes: { type: [String], enum: Object.values(ResourceType), default: [] },
    branchPricing: { type: [branchPricingSchema], default: [] },
    availableBranchIds: { type: [Schema.Types.ObjectId], ref: "Branch", default: [] }, // empty = all branches
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type Service = InferSchemaType<typeof serviceSchema> & { _id: Types.ObjectId };
export const ServiceModel = model("Service", serviceSchema);
