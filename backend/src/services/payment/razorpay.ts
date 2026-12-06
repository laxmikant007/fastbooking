import crypto from "crypto";
import Razorpay from "razorpay";
import { env } from "@/config/env";
import { ApiError } from "@/utils/apiError";
import type { PaymentProvider, ProviderEvent, CreateIntentArgs, CreateIntentResult } from "./index";
import { PaymentProviderName } from "@/constants/enums";

let client: Razorpay | null = null;
const rzp = () => (client ??= new Razorpay({ key_id: env.razorpayKeyId || "rzp_test_placeholder", key_secret: env.razorpayKeySecret || "secret" }));

export const razorpayProvider: PaymentProvider = {
  name: PaymentProviderName.RAZORPAY,

  async createIntent(args: CreateIntentArgs): Promise<CreateIntentResult> {
    const order = await rzp().orders.create({
      amount: Math.round(args.amount * 100), // INR paise
      currency: args.currency.toUpperCase(),
      notes: args.metadata,
    });
    return { providerRef: order.id, orderId: order.id };
  },

  verifyWebhook(rawBody: Buffer, headers): ProviderEvent {
    const sig = headers["x-razorpay-signature"];
    if (!sig || typeof sig !== "string") throw ApiError.badRequest("Missing x-razorpay-signature");
    const expected = crypto.createHmac("sha256", env.razorpayWebhookSecret).update(rawBody).digest("hex");
    const a = Buffer.from(expected);
    const b = Buffer.from(sig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw ApiError.badRequest("Invalid Razorpay signature");
    const body = JSON.parse(rawBody.toString("utf8"));
    const entity = body.payload?.payment?.entity ?? {};
    return {
      id: `${body.event}:${entity.id ?? body.payload?.order?.entity?.id ?? ""}`,
      type: body.event,
      paid: body.event === "payment.captured" || body.event === "order.paid",
      providerRef: entity.order_id ?? body.payload?.order?.entity?.id ?? entity.id ?? "",
      amount: typeof entity.amount === "number" ? entity.amount / 100 : undefined,
      metadata: (entity.notes as Record<string, string>) ?? {},
    };
  },
};
