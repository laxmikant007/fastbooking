import Stripe from "stripe";
import { env } from "@/config/env";
import { ApiError } from "@/utils/apiError";
import type { PaymentProvider, ProviderEvent, CreateIntentArgs, CreateIntentResult } from "./index";
import { PaymentProviderName } from "@/constants/enums";

let client: Stripe | null = null;
const stripe = () => (client ??= new Stripe(env.stripeSecretKey || "sk_test_placeholder"));

/** Create a hosted Stripe Checkout session for a booking group. Returns the redirect URL + session id. */
export async function createCheckoutSession(args: {
  amount: number; currency: string; metadata: Record<string, string>; successUrl: string; cancelUrl: string;
}): Promise<{ url: string; id: string }> {
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    line_items: [{
      price_data: {
        currency: args.currency.toLowerCase(),
        product_data: { name: "FastBooking appointment" },
        unit_amount: Math.round(args.amount * 100),
      },
      quantity: 1,
    }],
    metadata: args.metadata,
    success_url: args.successUrl,
    cancel_url: args.cancelUrl,
  });
  return { url: session.url ?? args.cancelUrl, id: session.id };
}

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
    if (event.type === "checkout.session.completed") {
      const s = event.data.object as Stripe.Checkout.Session;
      return {
        id: event.id,
        type: event.type,
        paid: s.payment_status === "paid",
        providerRef: s.id,
        amount: typeof s.amount_total === "number" ? s.amount_total / 100 : undefined,
        metadata: (s.metadata as Record<string, string>) ?? {},
      };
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
