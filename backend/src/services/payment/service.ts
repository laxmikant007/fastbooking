import { Types } from "mongoose";
import { PaymentModel, ProcessedWebhookModel, ReservationModel } from "@/models";
import { PaymentStatus, PaymentType } from "@/constants/enums";
import { confirm } from "@/services/booking";
import { ApiError } from "@/utils/apiError";
import { getProvider, ProviderEvent } from "./index";
import { createCheckoutSession } from "./stripe";
import { PaymentProviderName } from "@/constants/enums";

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
  }
  return { status: "processed" };
}

/** Verify + process a raw provider webhook. */
export async function processWebhook(providerName: string, rawBody: Buffer, headers: Record<string, string | string[] | undefined>) {
  const event = getProvider(providerName).verifyWebhook(rawBody, headers);
  return handlePaidEvent(providerName, event);
}
