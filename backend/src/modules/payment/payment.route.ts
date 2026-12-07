import { Router } from "express";
import { z } from "zod";
import { authGuard } from "@/middlewares/auth";
import { validateBody } from "@/middlewares/validate";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { PaymentProviderName, PaymentType } from "@/constants/enums";
import crypto from "crypto";
import { createIntentForGroup, createCheckoutForGroup, createCryptoInvoiceForGroup, processWebhook, handlePaidEvent } from "@/services/payment/service";
import { env } from "@/config/env";
import { ApiError } from "@/utils/apiError";
import { PaymentModel } from "@/models";

const intentSchema = z.object({
  groupId: z.string(),
  provider: z.nativeEnum(PaymentProviderName),
  type: z.nativeEnum(PaymentType).optional(),
  currency: z.string().optional(),
});

/** POST /api/payments/intent — create a provider intent/order for a held group. */
export const paymentRouter = Router();
paymentRouter.use(authGuard);
paymentRouter.post(
  "/intent",
  validateBody(intentSchema),
  asyncHandler(async (req, res) => {
    const result = await createIntentForGroup({ ...req.body, customerId: req.body.customerId });
    sendResponse(res, result);
  }),
);

const verifySchema = z.object({ groupId: z.string(), orderId: z.string(), paymentId: z.string(), signature: z.string() });

/** POST /api/payments/razorpay/verify — verify the Razorpay handler signature and confirm the booking. */
paymentRouter.post(
  "/razorpay/verify",
  validateBody(verifySchema),
  asyncHandler(async (req, res) => {
    if (!env.razorpayKeySecret) throw ApiError.badRequest("Razorpay is not configured");
    const { groupId, orderId, paymentId, signature } = req.body as Record<string, string>;
    const expected = crypto.createHmac("sha256", env.razorpayKeySecret).update(`${orderId}|${paymentId}`).digest("hex");
    const a = Buffer.from(expected), b = Buffer.from(signature);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw ApiError.badRequest("Invalid payment signature");
    // Confirm via the same idempotent path the webhook uses (safe if the webhook also fires).
    const result = await handlePaidEvent("razorpay", {
      id: `verify:${paymentId}`, type: "payment.captured", paid: true, providerRef: orderId, metadata: { groupId },
    });
    sendResponse(res, result);
  }),
);

const checkoutSchema = z.object({ groupId: z.string(), successUrl: z.string().url(), cancelUrl: z.string().url(), customerId: z.string().optional() });

/** POST /api/payments/checkout — hosted Stripe Checkout; booking confirms via the webhook. */
paymentRouter.post(
  "/checkout",
  validateBody(checkoutSchema),
  asyncHandler(async (req, res) => {
    const result = await createCheckoutForGroup(req.body);
    sendResponse(res, result);
  }),
);

/** POST /api/payments/crypto — hosted NOWPayments invoice; booking confirms via the IPN webhook. */
paymentRouter.post(
  "/crypto",
  validateBody(checkoutSchema),
  asyncHandler(async (req, res) => {
    const result = await createCryptoInvoiceForGroup(req.body);
    sendResponse(res, result);
  }),
);

/**
 * DEV ONLY — simulate a successful payment so the booking flow is demoable without Stripe Elements.
 * Disabled in production, where confirmation happens solely via the verified webhook above.
 */
if (env.nodeEnv !== "production") {
  paymentRouter.post(
    "/dev-confirm/:groupId",
    asyncHandler(async (req, res) => {
      const payment = await PaymentModel.findOne({ groupId: req.params.groupId });
      const result = await handlePaidEvent(payment?.provider ?? "stripe", {
        id: `dev_${req.params.groupId}`, type: "dev.paid", paid: true,
        providerRef: payment?.providerRef ?? "", metadata: { groupId: req.params.groupId },
      });
      sendResponse(res, result);
    }),
  );
}

/** POST /api/payment/webhook/:provider — raw body (see app.ts), signature-verified, idempotent. */
export const webhookRouter = Router();
webhookRouter.post(
  "/:provider",
  asyncHandler(async (req, res) => {
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
    const result = await processWebhook(req.params.provider, raw, req.headers);
    sendResponse(res, result);
  }),
);
