import Stripe from "stripe";
import { env } from "@/config/env";
import { ApiError } from "@/utils/apiError";
import type { PaymentProvider, ProviderEvent, CreateIntentArgs, CreateIntentResult } from "./index";
import { PaymentProviderName } from "@/constants/enums";

let client: Stripe | null = null;
const stripe = () => (client ??= new Stripe(env.stripeSecretKey || "sk_test_placeholder"));

export const stripeProvider: PaymentProvider = {
  name: PaymentProviderName.STRIPE,

  async createIntent(args: CreateIntentArgs): Promise<CreateIntentResult> {
    const intent = await stripe().paymentIntents.create({
      amount: Math.round(args.amount * 100), // INR paise
      currency: args.currency.toLowerCase(),
      metadata: args.metadata,
      automatic_payment_methods: { enabled: true },
    });
    return { providerRef: intent.id, clientSecret: intent.client_secret ?? undefined };
  },

  verifyWebhook(rawBody: Buffer, headers): ProviderEvent {
    const sig = headers["stripe-signature"];
    if (!sig || typeof sig !== "string") throw ApiError.badRequest("Missing stripe-signature");
    let event: Stripe.Event;
    try {
      event = stripe().webhooks.constructEvent(rawBody, sig, env.stripeWebhookSecret);
    } catch {
      throw ApiError.badRequest("Invalid Stripe signature");
    }
    const obj = event.data.object as Stripe.PaymentIntent;
    return {
      id: event.id,
      type: event.type,
      paid: event.type === "payment_intent.succeeded",
      providerRef: obj.id,
      amount: typeof obj.amount === "number" ? obj.amount / 100 : undefined,
      metadata: (obj.metadata as Record<string, string>) ?? {},
    };
  },
};
