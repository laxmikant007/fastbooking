import { Router } from "express";
import { AppointmentModel, PaymentModel } from "@/models";
import { authGuard, requireRole } from "@/middlewares/auth";
import { makeList, makeGet } from "@/utils/crud";
import { scopeFilter } from "@/utils/scopedQuery";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { ApiError } from "@/utils/apiError";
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

/** Full booking details for staff: guest, stay, payment and the confirmation receipt. */
router.get(
  "/:id/details",
  asyncHandler(async (req, res) => {
    const scope = scopeFilter(AppointmentModel, req) as Record<string, unknown>;
    const a = await AppointmentModel.findOne({ ...scope, _id: req.params.id })
      .populate<{ businessId: { name?: string; city?: string; photoUrl?: string; policies?: { checkIn?: string; checkOut?: string; cancellation?: string } } | null }>({ path: "businessId", select: "name city photoUrl policies" })
      .populate<{ branchId: { name?: string; address?: string } | null }>({ path: "branchId", select: "name address" })
      .populate<{ customerId: { name?: string; email?: string; phone?: string } | null }>({ path: "customerId", select: "name email phone" })
      .lean();
    if (!a) throw ApiError.notFound("Booking not found");

    const payment = await PaymentModel.findOne({ $or: [{ appointmentId: a._id }, { groupId: a.groupId }] }).sort({ createdAt: -1 }).lean();
    const nights = Math.max(1, Math.round((+new Date(a.end) - +new Date(a.start)) / 86_400_000));
    const email = a.customerId?.email ?? null;

    sendResponse(res, {
      booking: {
        ref: `FB-${String(a._id).slice(-6).toUpperCase()}`,
        hotel: a.businessId?.name ?? null, city: a.businessId?.city ?? null,
        property: a.branchId?.name ?? null, address: a.branchId?.address ?? null,
        room: (a.services ?? []).map((s) => s.name).filter(Boolean).join(", ") || "Room",
        checkIn: a.start, checkOut: a.end, nights, rooms: a.rooms ?? 1, guests: a.guests ?? 1,
        status: a.status, totalPrice: a.totalPrice, amountPaid: a.amountPaid ?? 0,
        policies: a.businessId?.policies ?? null,
      },
      customer: { name: a.customerId?.name ?? null, email, phone: a.customerId?.phone ?? null },
      payment: payment ? { provider: payment.provider, amount: payment.amount, currency: payment.currency ?? "INR", status: payment.status, providerRef: payment.providerRef } : null,
      // The confirmation receipt email is sent on verified payment; CONFIRMED + an email on file = it went out.
      confirmation: { emailed: a.status === AppointmentStatus.CONFIRMED && !!email, to: email, subject: a.businessId?.name ? `Booking confirmed · ${a.businessId.name}` : "Booking confirmed" },
    });
  }),
);

router.get("/", makeList(AppointmentModel, { filterFields: ["branchId", "employeeId", "customerId", "status"] }));
router.get("/:id", makeGet(AppointmentModel));

export default router;
