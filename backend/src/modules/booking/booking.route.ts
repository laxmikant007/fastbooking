import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { authGuard, requireRole } from "@/middlewares/auth";
import { validateBody } from "@/middlewares/validate";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { ApiError } from "@/utils/apiError";
import { Role, STAFF_ROLES } from "@/constants/roles";
import { BranchModel, CustomerModel, UserModel } from "@/models";
import { hold, confirm, cancel, reschedule } from "@/services/booking";

const holdItem = z.object({
  serviceId: z.string(),
  employeeId: z.string(),
  resourceIds: z.array(z.string()).optional(),
  slotStart: z.coerce.date(),
  slotEnd: z.coerce.date(),
});
// customerId is only honoured for staff booking on a guest's behalf; a CUSTOMER's profile is resolved server-side.
const holdSchema = z.object({ branchId: z.string(), customerId: z.string().optional(), items: z.array(holdItem).min(1) });

/** Find-or-create the Customer profile for a portal user under a given business (hotel). */
async function resolveCustomerForUser(userId: Types.ObjectId, businessId: Types.ObjectId): Promise<Types.ObjectId> {
  const existing = await CustomerModel.findOne({ userId, businessId });
  if (existing) return existing._id;
  const user = await UserModel.findById(userId).lean();
  const created = await CustomerModel.create({ businessId, userId, name: user?.name ?? "Guest", email: user?.email ?? "" });
  return created._id;
}
const rescheduleSchema = z.object({ start: z.coerce.date(), end: z.coerce.date(), employeeId: z.string().optional() });

const router = Router();
router.use(authGuard);

router.post(
  "/hold",
  validateBody(holdSchema),
  asyncHandler(async (req, res) => {
    // businessId is derived from the branch (authoritative) so public guests who carry no businessId can book.
    const branch = await BranchModel.findById(req.body.branchId).lean();
    if (!branch) throw ApiError.badRequest("Unknown branch");
    const businessId = String(branch.businessId);

    let customerId: string;
    if (req.auth!.role === Role.CUSTOMER) {
      // The guest only ever books as themselves — their customer profile is created under the hotel on demand.
      customerId = String(await resolveCustomerForUser(new Types.ObjectId(req.auth!.userId), branch.businessId));
    } else {
      // Staff booking on a guest's behalf, within their own tenant.
      if (req.auth!.role !== Role.SUPER_ADMIN && businessId !== req.auth!.businessId) throw ApiError.forbidden("Branch is not in your business");
      if (!req.body.customerId) throw ApiError.badRequest("customerId is required");
      customerId = req.body.customerId;
    }

    try {
      const result = await hold({ businessId, branchId: req.body.branchId, customerId, items: req.body.items });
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
