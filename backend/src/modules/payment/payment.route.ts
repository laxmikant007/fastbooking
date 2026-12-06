import { Router } from "express";
import { z } from "zod";
import { authGuard } from "@/middlewares/auth";
import { validateBody } from "@/middlewares/validate";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { PaymentProviderName, PaymentType } from "@/constants/enums";
import { createIntentForGroup, createCheckoutForGroup, processWebhook, handlePaidEvent } from "@/services/payment/service";
import { env } from "@/config/env";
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
