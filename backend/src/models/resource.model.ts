import { Schema, model, Types, InferSchemaType } from "mongoose";
import { ResourceType } from "@/constants/enums";

const resourceSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true },
    branchId: { type: Schema.Types.ObjectId, ref: "Branch", required: true },
    type: { type: String, enum: Object.values(ResourceType), required: true },
    name: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

resourceSchema.index({ businessId: 1, branchId: 1, type: 1 });

export type Resource = InferSchemaType<typeof resourceSchema> & { _id: Types.ObjectId };
export const ResourceModel = model("Resource", resourceSchema);
