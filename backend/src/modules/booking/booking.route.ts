import { Router } from "express";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { authGuard, requireRole } from "@/middlewares/auth";
import { validateBody } from "@/middlewares/validate";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { ApiError } from "@/utils/apiError";
import { Role, STAFF_ROLES } from "@/constants/roles";
import { hold, confirm, cancel, reschedule } from "@/services/booking";

const holdItem = z.object({
  serviceId: z.string(),
  employeeId: z.string(),
  resourceIds: z.array(z.string()).optional(),
  slotStart: z.coerce.date(),
  slotEnd: z.coerce.date(),
});
const holdSchema = z.object({ branchId: z.string(), customerId: z.string(), items: z.array(holdItem).min(1) });
const rescheduleSchema = z.object({ start: z.coerce.date(), end: z.coerce.date(), employeeId: z.string().optional() });

const router = Router();
router.use(authGuard);

router.post(
  "/hold",
  validateBody(holdSchema),
  asyncHandler(async (req, res) => {
    const businessId = req.auth!.role === Role.SUPER_ADMIN ? (req.body.businessId as string) : req.auth!.businessId!;
    try {
      const result = await hold({ businessId, branchId: req.body.branchId, customerId: req.body.customerId, items: req.body.items });
      sendResponse(res, result, StatusCodes.CREATED);
    } catch (err) {
      if ((err as { locked?: boolean }).locked) throw ApiError.conflict("Slot is being booked by someone else");
      throw err;
    }
  }),
);

// Staff may confirm a booking directly (e.g. pay-at-counter); public bookings confirm via the payment webhook.
router.post(
  "/:groupId/confirm",
  requireRole(...STAFF_ROLES),
  asyncHandler(async (req, res) => {
    const appts = await confirm(req.params.groupId);
    sendResponse(res, { appointments: appts }, StatusCodes.CREATED);
  }),
);

router.post(
  "/:id/reschedule",
  validateBody(rescheduleSchema),
  asyncHandler(async (req, res) => {
    const appt = await reschedule(req.params.id, req.body.start, req.body.end, req.body.employeeId);
    sendResponse(res, appt);
  }),
);

router.post(
  "/:id/cancel",
  asyncHandler(async (req, res) => {
    sendResponse(res, await cancel(req.params.id));
  }),
);

export default router;
