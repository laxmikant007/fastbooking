import { Router } from "express";
import { AppointmentModel } from "@/models";
import { authGuard, requireRole } from "@/middlewares/auth";
import { makeList, makeGet } from "@/utils/crud";
import { scopeFilter } from "@/utils/scopedQuery";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { STAFF_ROLES } from "@/constants/roles";
import { AppointmentStatus } from "@/constants/enums";

// Read-only appointment list/detail for staff (create/cancel/reschedule live in the booking module).
const router = Router();
router.use(authGuard, requireRole(...STAFF_ROLES));

/**
 * Calendar feed: every appointment/stay that OVERLAPS [from, to), scoped to the requester.
 * Overlap (start < to && end > from) so a multi-night hotel stay shows on each day it occupies.
 */
router.get(
  "/calendar",
  asyncHandler(async (req, res) => {
    const from = new Date(String(req.query.from));
    const to = new Date(String(req.query.to));
    if (isNaN(+from) || isNaN(+to)) return sendResponse(res, []);
    const scope = scopeFilter(AppointmentModel, req) as Record<string, unknown>;
    const appts = await AppointmentModel.find({
      ...scope, status: { $ne: AppointmentStatus.CANCELLED }, start: { $lt: to }, end: { $gt: from },
    })
      .sort({ start: 1 })
      .limit(500)
      .populate<{ customerId: { name?: string } | null }>({ path: "customerId", select: "name" })
      .lean();
    sendResponse(res, appts.map((a) => ({
      _id: a._id, start: a.start, end: a.end, status: a.status, totalPrice: a.totalPrice,
      rooms: a.rooms ?? 1, guests: a.guests ?? 1,
      guest: a.customerId?.name ?? null,
      room: (a.services ?? []).map((s) => s.name).filter(Boolean).join(", ") || null,
    })));
  }),
);

router.get("/", makeList(AppointmentModel, { filterFields: ["branchId", "employeeId", "customerId", "status"] }));
router.get("/:id", makeGet(AppointmentModel));

export default router;
