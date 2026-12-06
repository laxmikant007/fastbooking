import { Schema, model, Types, InferSchemaType } from "mongoose";
import { PaymentProviderName } from "@/constants/enums";

/** Idempotency ledger: a unique (provider, providerEventId) blocks duplicate webhook processing. */
const processedWebhookSchema = new Schema(
  {
    provider: { type: String, enum: Object.values(PaymentProviderName), required: true },
    providerEventId: { type: String, required: true },
    processedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true },
);

processedWebhookSchema.index({ provider: 1, providerEventId: 1 }, { unique: true });

export type ProcessedWebhook = InferSchemaType<typeof processedWebhookSchema> & { _id: Types.ObjectId };
export const ProcessedWebhookModel = model("ProcessedWebhook", processedWebhookSchema);
