import { nowpaymentsProvider, nowpaymentsSignature } from "@/services/payment/nowpayments";
import { env } from "@/config/env";

const body = (status: string) => ({
  payment_status: status, order_id: "grp-123", invoice_id: 777, payment_id: 999, price_amount: 8188, price_currency: "inr",
});

describe("NOWPayments IPN webhook", () => {
  it("accepts a correctly-signed 'finished' IPN and marks it paid, keyed to the group", () => {
    const b = body("finished");
    const raw = Buffer.from(JSON.stringify(b));
    const sig = nowpaymentsSignature(env.nowpaymentsIpnSecret, b);
    const ev = nowpaymentsProvider.verifyWebhook(raw, { "x-nowpayments-sig": sig });
    expect(ev.paid).toBe(true);
    expect(ev.metadata.groupId).toBe("grp-123");
    expect(ev.providerRef).toBe("777");
  });

  it("treats a 'waiting' status as not paid", () => {
    const b = body("waiting");
    const sig = nowpaymentsSignature(env.nowpaymentsIpnSecret, b);
    const ev = nowpaymentsProvider.verifyWebhook(Buffer.from(JSON.stringify(b)), { "x-nowpayments-sig": sig });
    expect(ev.paid).toBe(false);
  });

  it("rejects a tampered body / wrong signature", () => {
    const b = body("finished");
    const sig = nowpaymentsSignature(env.nowpaymentsIpnSecret, b);
    const tampered = { ...b, price_amount: 1 }; // changed amount, old signature
    expect(() => nowpaymentsProvider.verifyWebhook(Buffer.from(JSON.stringify(tampered)), { "x-nowpayments-sig": sig })).toThrow();
    expect(() => nowpaymentsProvider.verifyWebhook(Buffer.from(JSON.stringify(b)), { "x-nowpayments-sig": "deadbeef" })).toThrow();
  });

  it("signature is order-independent (keys sorted at every level)", () => {
    const a = nowpaymentsSignature("s", { b: 1, a: 2 });
    const c = nowpaymentsSignature("s", { a: 2, b: 1 });
    expect(a).toBe(c);
  });
});
