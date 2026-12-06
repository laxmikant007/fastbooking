import { Schema, model, Types, InferSchemaType } from "mongoose";

/** Append-only trail of sensitive mutations (spec §13). */
const auditLogSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", index: true },
    actorId: { type: Schema.Types.ObjectId, ref: "User" },
    actorRole: { type: String },
    action: { type: String, required: true }, // e.g. "appointment.cancel", "payment.refund"
    resource: { type: String, required: true }, // collection name
    resourceId: { type: Schema.Types.ObjectId },
    before: { type: Schema.Types.Mixed },
    after: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: "ts", updatedAt: false } },
);

auditLogSchema.index({ businessId: 1, ts: -1 });

export type AuditLog = InferSchemaType<typeof auditLogSchema> & { _id: Types.ObjectId };
export const AuditLogModel = model("AuditLog", auditLogSchema);
