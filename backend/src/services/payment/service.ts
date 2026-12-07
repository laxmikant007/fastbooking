import { Types } from "mongoose";
import { PaymentModel, ProcessedWebhookModel, ReservationModel, AppointmentModel } from "@/models";
import { PaymentStatus, PaymentType } from "@/constants/enums";
import { confirm } from "@/services/booking";
import { sendEmail } from "@/services/email";
import { logger } from "@/utils/logger";
import { ApiError } from "@/utils/apiError";
import { getProvider, ProviderEvent } from "./index";
import { createCheckoutSession } from "./stripe";
import { createNowpaymentsInvoice } from "./nowpayments";
import { env } from "@/config/env";
import { PaymentProviderName } from "@/constants/enums";

/** Email the guest a booking confirmation + receipt once their payment is verified. */
export async function sendBookingConfirmation(groupId: string): Promise<boolean> {
  const appts = await AppointmentModel.find({ groupId })
    .populate<{ customerId: { name?: string; email?: string } | null }>({ path: "customerId", select: "name email" })
    .populate<{ businessId: { name?: string } | null }>({ path: "businessId", select: "name" })
    .populate<{ branchId: { name?: string } | null }>({ path: "branchId", select: "name" })
    .lean();
  const a = appts[0];
  const to = a?.customerId?.email;
  if (!to) return false;

  const hotel = a.businessId?.name ?? "Your hotel";
  const property = a.branchId?.name ?? "";
  const rooms = appts.flatMap((x) => (x.services ?? []).map((s) => s.name)).filter(Boolean).join(", ") || "Room";
  const total = appts.reduce((sum, x) => sum + (x.totalPrice ?? 0), 0);
  const checkIn = new Date(a.start).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  const row = (k: string, v: string) => `<tr><td style="padding:6px 0;color:#737a75">${k}</td><td style="padding:6px 0;text-align:right;color:#171a18;font-weight:600">${v}</td></tr>`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:auto;color:#171a18">
      <h2 style="color:#1769f5;margin:0 0 4px">Booking confirmed ✅</h2>
      <p style="color:#737a75;margin:0 0 16px">Thanks ${a.customerId?.name ?? "there"} — your stay is booked and paid.</p>
      <div style="border:1px solid #e6e8e6;border-radius:12px;padding:16px">
        <table style="width:100%;border-collapse:collapse;font-size:14px">
          ${row("Hotel", hotel)}${property ? row("Property", property) : ""}${row("Room", rooms)}${row("Check-in", checkIn)}
          <tr><td style="padding:10px 0 0;border-top:1px solid #e6e8e6;color:#737a75">Amount paid</td><td style="padding:10px 0 0;border-top:1px solid #e6e8e6;text-align:right;font-weight:700">₹${total}</td></tr>
        </table>
      </div>
      <p style="color:#9aa09a;font-size:12px;margin-top:16px">Receipt for booking group ${groupId}. See all your stays under "My bookings".</p>
    </div>`;
  return sendEmail(to, `Booking confirmed · ${hotel}`, html);
}

/** Create a payment intent/order for a held reservation group and record a CREATED Payment. */
export async function createIntentForGroup(args: { groupId: string; provider: string; customerId?: string; type?: PaymentType; currency?: string }) {
  const reservations = await ReservationModel.find({ groupId: args.groupId, expiresAt: { $gt: new Date() } }).lean();
  if (!reservations.length) throw ApiError.conflict("Reservation expired");
  const amount = reservations.reduce((s, r) => s + (r.totalPrice ?? 0), 0);
  const currency = args.currency ?? "INR";

  const provider = getProvider(args.provider);
  const intent = await provider.createIntent({ amount, currency, metadata: { groupId: args.groupId } });

  const payment = await PaymentModel.create({
    businessId: reservations[0].businessId,
    groupId: args.groupId,
    customerId: args.customerId ? new Types.ObjectId(args.customerId) : reservations[0].customerId,
    provider: provider.name,
    providerRef: intent.providerRef,
    amount,
    currency,
    type: args.type ?? PaymentType.FULL,
    status: PaymentStatus.CREATED,
  });

  return { paymentId: String(payment._id), amount, currency, ...intent };
}

/** Create a Stripe Checkout session for a held group + a CREATED Payment keyed by the session id. */
export async function createCheckoutForGroup(args: { groupId: string; successUrl: string; cancelUrl: string; customerId?: string; currency?: string }) {
  const reservations = await ReservationModel.find({ groupId: args.groupId, expiresAt: { $gt: new Date() } }).lean();
  if (!reservations.length) throw ApiError.conflict("Reservation expired");
  const amount = reservations.reduce((s, r) => s + (r.totalPrice ?? 0), 0);
  const currency = args.currency ?? "INR";

  const session = await createCheckoutSession({ amount, currency, metadata: { groupId: args.groupId }, successUrl: args.successUrl, cancelUrl: args.cancelUrl });

  await PaymentModel.create({
    businessId: reservations[0].businessId,
    groupId: args.groupId,
    customerId: args.customerId ? new Types.ObjectId(args.customerId) : reservations[0].customerId,
    provider: PaymentProviderName.STRIPE,
    providerRef: session.id,
    amount,
    currency,
    type: PaymentType.FULL,
    status: PaymentStatus.CREATED,
  });

  return { url: session.url, amount, currency };
}

/** NOWPayments hosted crypto invoice for a held group; the IPN webhook confirms the booking. */
export async function createCryptoInvoiceForGroup(args: { groupId: string; successUrl: string; cancelUrl: string; customerId?: string; currency?: string }) {
  const reservations = await ReservationModel.find({ groupId: args.groupId, expiresAt: { $gt: new Date() } }).lean();
  if (!reservations.length) throw ApiError.conflict("Reservation expired");
  const amount = reservations.reduce((s, r) => s + (r.totalPrice ?? 0), 0); // INR — the booking total
  // Price the crypto invoice in USD (sandbox estimates USD reliably; INR often 400s). Booking records stay INR.
  const usdAmount = Math.max(1, Math.round((amount / env.usdInrRate) * 100) / 100);

  const invoice = await createNowpaymentsInvoice({
    orderId: args.groupId, amount: usdAmount, currency: "USD", label: `FastBooking stay ${args.groupId.slice(0, 8)} (₹${amount})`,
    ipnUrl: `${env.apiPublicUrl}/api/payment/webhook/nowpayments`,
    successUrl: args.successUrl, cancelUrl: args.cancelUrl,
  });

  await PaymentModel.create({
    businessId: reservations[0].businessId,
    groupId: args.groupId,
    customerId: args.customerId ? new Types.ObjectId(args.customerId) : reservations[0].customerId,
    provider: PaymentProviderName.NOWPAYMENTS,
    providerRef: invoice.ref,
    amount,
    currency: "INR",
    type: PaymentType.FULL,
    status: PaymentStatus.CREATED,
  });

  return { url: invoice.url, amount, currency: "INR" };
}

/**
 * Idempotently process a verified paid event: the unique (provider, eventId) insert is the gate.
 * On first receipt, mark the Payment PAID and confirm the booking. Confirmation NEVER happens from
 * the frontend — only here, from a verified webhook.
 */
export async function handlePaidEvent(provider: string, event: ProviderEvent): Promise<{ status: "processed" | "duplicate" | "ignored" }> {
  if (!event.paid) return { status: "ignored" };

  try {
    await ProcessedWebhookModel.create({ provider, providerEventId: event.id });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return { status: "duplicate" };
    throw err;
  }

  const payment = await PaymentModel.findOne({ provider, providerRef: event.providerRef });
  const groupId = event.metadata.groupId || payment?.groupId;
  if (payment) {
    payment.status = PaymentStatus.PAID;
    await payment.save();
  }
  if (groupId) {
    const appts = (await confirm(groupId, payment ? String(payment._id) : undefined)) as Array<{ _id: Types.ObjectId }>;
    if (payment && appts[0]) {
      payment.appointmentId = appts[0]._id;
      await payment.save();
    }
    // Fire-and-forget confirmation email — a send failure must never break webhook idempotency.
    await sendBookingConfirmation(groupId).catch((err) => logger.error({ err }, "booking confirmation email failed"));
  }
  return { status: "processed" };
}

/** Verify + process a raw provider webhook. */
export async function processWebhook(providerName: string, rawBody: Buffer, headers: Record<string, string | string[] | undefined>) {
  const event = getProvider(providerName).verifyWebhook(rawBody, headers);
  return handlePaidEvent(providerName, event);
}
