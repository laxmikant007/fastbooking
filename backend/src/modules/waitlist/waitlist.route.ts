import { Router } from "express";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { WaitlistModel } from "@/models";
import { authGuard, requireRole } from "@/middlewares/auth";
import { validateBody } from "@/middlewares/validate";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { makeList } from "@/utils/crud";
import { STAFF_ROLES, Role } from "@/constants/roles";
import { joinWaitlist } from "@/services/waitlist";

const joinSchema = z.object({
  branchId: z.string(),
  serviceId: z.string(),
  customerId: z.string(),
  preferredFrom: z.coerce.date(),
  preferredTo: z.coerce.date(),
});

const router = Router();
router.use(authGuard);

router.post(
  "/",
  validateBody(joinSchema),
  asyncHandler(async (req, res) => {
    const businessId = req.auth!.role === Role.SUPER_ADMIN ? (req.body.businessId as string) : req.auth!.businessId!;
    const entry = await joinWaitlist({ ...req.body, businessId });
    sendResponse(res, entry, StatusCodes.CREATED);
  }),
);

router.get("/", requireRole(...STAFF_ROLES), makeList(WaitlistModel, { filterFields: ["branchId", "serviceId", "status"] }));

export default router;
