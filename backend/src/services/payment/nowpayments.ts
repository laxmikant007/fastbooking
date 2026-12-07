import crypto from "crypto";
import { env } from "@/config/env";
import { ApiError } from "@/utils/apiError";
import { PaymentProviderName } from "@/constants/enums";
import type { PaymentProvider, ProviderEvent } from "./index";

/** NOWPayments signs JSON.stringify of the body with its keys sorted at every level. */
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value as object).sort().map((k) => [k, sortKeys((value as Record<string, unknown>)[k])]));
  }
  return value;
}

export function nowpaymentsSignature(secret: string, body: unknown): string {
  return crypto.createHmac("sha512", secret).update(JSON.stringify(sortKeys(body))).digest("hex");
}

/** Create a NOWPayments hosted invoice (customer picks the coin on NOWPayments' page). */
export async function createNowpaymentsInvoice(o: {
  orderId: string; amount: number; currency: string; label: string; ipnUrl: string; successUrl: string; cancelUrl: string;
}): Promise<{ ref: string; url: string }> {
  if (!env.nowpaymentsApiKey) throw ApiError.badRequest("Crypto payments are not configured");
  const res = await fetch(`${env.nowpaymentsApiUrl}/invoice`, {
    method: "POST",
    headers: { "x-api-key": env.nowpaymentsApiKey, "content-type": "application/json" },
    body: JSON.stringify({
      price_amount: o.amount,
      price_currency: o.currency.toLowerCase(),
      order_id: o.orderId,
      order_description: o.label,
      ipn_callback_url: o.ipnUrl,
      success_url: o.successUrl,
      cancel_url: o.cancelUrl,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string | number; invoice_url?: string; message?: string };
  if (!res.ok || !data.invoice_url || data.id === undefined) {
    throw ApiError.badRequest(`NOWPayments ${res.status}: ${data.message ?? "could not create invoice"}`);
  }
  return { ref: String(data.id), url: data.invoice_url };
}

const PAID_STATUSES = new Set(["finished", "confirmed"]);

export const nowpaymentsProvider: PaymentProvider = {
  name: PaymentProviderName.NOWPAYMENTS,

  async createIntent() {
    throw ApiError.badRequest("NOWPayments uses the hosted invoice flow (POST /payments/crypto)");
  },

  verifyWebhook(rawBody: Buffer, headers): ProviderEvent {
    const sig = headers["x-nowpayments-sig"];
    if (!sig || typeof sig !== "string") throw ApiError.badRequest("Missing x-nowpayments-sig");
    const body = JSON.parse(rawBody.toString("utf8")) as Record<string, unknown>;
    const expected = nowpaymentsSignature(env.nowpaymentsIpnSecret, body);
    const a = Buffer.from(expected), b = Buffer.from(sig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw ApiError.badRequest("Invalid NOWPayments signature");

    const status = String(body.payment_status ?? "");
    return {
      id: `${status}:${body.payment_id ?? body.invoice_id ?? body.order_id ?? ""}`,
      type: `nowpayments.${status}`,
      paid: PAID_STATUSES.has(status),
      providerRef: String(body.invoice_id ?? body.order_id ?? ""),
      amount: typeof body.price_amount === "number" ? (body.price_amount as number) : undefined,
      metadata: { groupId: String(body.order_id ?? "") },
    };
  },
};
