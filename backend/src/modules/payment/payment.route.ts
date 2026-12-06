import { Router } from "express";
import { z } from "zod";
import { authGuard } from "@/middlewares/auth";
import { validateBody } from "@/middlewares/validate";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { PaymentProviderName, PaymentType } from "@/constants/enums";
import { createIntentForGroup, processWebhook } from "@/services/payment/service";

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
