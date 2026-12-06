import { Schema, model, Types, InferSchemaType } from "mongoose";
import { Role } from "@/constants/roles";

const userSchema = new Schema(
  {
    // Super admins and customers may have no businessId; staff/owner are scoped to one.
    businessId: { type: Schema.Types.ObjectId, ref: "Business", default: null },
    role: { type: String, enum: Object.values(Role), required: true },
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    googleId: { type: String, index: true }, // set when the account signed in with Google
    avatarUrl: { type: String }, // profile photo (e.g. from Google)
    allowedBranchIds: { type: [Schema.Types.ObjectId], ref: "Branch", default: [] },
    fcmTokens: { type: [String], default: [] }, // web-push device tokens (FCM)
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ businessId: 1, role: 1 });

export type User = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId };
export const UserModel = model("User", userSchema);
