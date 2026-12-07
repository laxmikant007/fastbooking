import { PaymentProviderName } from "@/constants/enums";
import { ApiError } from "@/utils/apiError";
import { stripeProvider } from "./stripe";
import { razorpayProvider } from "./razorpay";
import { nowpaymentsProvider } from "./nowpayments";

/** A normalized payment event parsed from a provider webhook. */
export interface ProviderEvent {
  id: string; // provider event id — the idempotency key
  type: string;
  paid: boolean; // true when this event means "payment succeeded"
  providerRef: string; // intent/order id tying back to our Payment
  amount?: number;
  metadata: Record<string, string>;
}

export interface CreateIntentArgs {
  amount: number; // minor units handled inside the adapter
  currency: string;
  metadata: Record<string, string>;
}
export interface CreateIntentResult {
  providerRef: string;
  clientSecret?: string; // Stripe
  orderId?: string; // Razorpay
  publishableHint?: string;
}

export interface PaymentProvider {
  name: PaymentProviderName;
  createIntent(args: CreateIntentArgs): Promise<CreateIntentResult>;
  /** Verify the raw webhook body + signature headers; throws ApiError(400) on failure. */
  verifyWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): ProviderEvent;
}

export function getProvider(name: string): PaymentProvider {
  if (name === PaymentProviderName.STRIPE) return stripeProvider;
  if (name === PaymentProviderName.RAZORPAY) return razorpayProvider;
  if (name === PaymentProviderName.NOWPAYMENTS) return nowpaymentsProvider;
  throw ApiError.badRequest(`Unknown payment provider: ${name}`);
}
