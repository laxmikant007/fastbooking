import { Schema, model, Types, InferSchemaType } from "mongoose";

const customerSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User" }, // set when the customer has portal login
    name: { type: String, required: true },
    email: { type: String, lowercase: true, trim: true },
    phone: { type: String },
    notes: { type: String }, // internal staff notes
    preferences: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

customerSchema.index({ businessId: 1, name: "text", email: "text", phone: "text" });

export type Customer = InferSchemaType<typeof customerSchema> & { _id: Types.ObjectId };
export const CustomerModel = model("Customer", customerSchema);
