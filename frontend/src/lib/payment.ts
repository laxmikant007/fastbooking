import { api } from "./api";

export const RAZORPAY_KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";

export interface PaymentMethods { stripe: boolean; razorpay: boolean; nowpayments: boolean }

export async function fetchPaymentMethods(): Promise<PaymentMethods> {
  try {
    const m = await api.get<PaymentMethods>("/public/payment-methods");
    // Razorpay also needs the public key id baked into the client; NOWPayments is a hosted redirect.
    return { stripe: m.stripe, razorpay: m.razorpay && !!RAZORPAY_KEY_ID, nowpayments: !!m.nowpayments };
  } catch {
    return { stripe: true, razorpay: false, nowpayments: false };
  }
}

/** Pay a held group with crypto via NOWPayments' hosted invoice (redirect). */
export async function payWithCrypto(groupId: string, hotelId: string) {
  const origin = window.location.origin;
  const { url } = await api.post<{ url: string }>("/payments/crypto", {
    groupId, successUrl: `${origin}/me/bookings/?booked=1`, cancelUrl: `${origin}/hotel/?id=${hotelId}`,
  });
  window.location.href = url;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window { Razorpay?: any }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/** Pay a held group with Stripe hosted Checkout (redirect). */
export async function payWithStripe(groupId: string, hotelId: string) {
  const origin = window.location.origin;
  const { url } = await api.post<{ url: string }>("/payments/checkout", {
    groupId, successUrl: `${origin}/me/bookings/?booked=1`, cancelUrl: `${origin}/hotel/?id=${hotelId}`,
  });
  window.location.href = url;
}

/** Pay a held group with the Razorpay modal; verifies server-side, then returns to My bookings. */
export async function payWithRazorpay(groupId: string, opts: { name?: string; email?: string; onClose?: () => void }) {
  const ok = await loadRazorpayScript();
  if (!ok || !window.Razorpay) throw new Error("Could not load Razorpay. Please try another method.");
  const intent = await api.post<{ orderId: string; amount: number; currency: string }>("/payments/intent", { groupId, provider: "razorpay", currency: "INR" });

  await new Promise<void>((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: RAZORPAY_KEY_ID,
      amount: Math.round(intent.amount * 100),
      currency: intent.currency || "INR",
      name: "FastBooking",
      description: "Hotel booking",
      order_id: intent.orderId,
      theme: { color: "#1769F5" },
      prefill: { name: opts.name || "", email: opts.email || "" },
      modal: { ondismiss: () => { opts.onClose?.(); resolve(); } },
      handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        try {
          await api.post("/payments/razorpay/verify", {
            groupId, orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature,
          });
          window.location.href = `${window.location.origin}/me/bookings/?booked=1`;
          resolve();
        } catch (e) { reject(e); }
      },
    });
    rzp.on("payment.failed", (resp: { error?: { description?: string } }) => reject(new Error(resp.error?.description || "Payment failed")));
    rzp.open();
  });
}
