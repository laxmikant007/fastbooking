import { Router } from "express";
import { BusinessModel, BranchModel, ServiceModel } from "@/models";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { ApiError } from "@/utils/apiError";
import { listHotels, listDestinations, getHotel, roomAvailability } from "@/services/hotel";
import { env } from "@/config/env";

/** Unauthenticated discovery endpoints for the public booking portal. */
const router = Router();

/** Which payment providers are configured on the server (so the client only offers working ones). */
router.get("/payment-methods", asyncHandler(async (_req, res) => {
  sendResponse(res, {
    stripe: Boolean(env.stripeSecretKey),
    razorpay: Boolean(env.razorpayKeyId && env.razorpayKeySecret),
    nowpayments: Boolean(env.nowpaymentsApiKey && env.nowpaymentsIpnSecret),
  });
}));

// ---- Hotel marketplace discovery ----
router.get("/hotels", asyncHandler(async (req, res) => {
  sendResponse(res, await listHotels({ city: req.query.city as string | undefined, q: req.query.q as string | undefined }));
}));

router.get("/destinations", asyncHandler(async (_req, res) => {
  sendResponse(res, await listDestinations());
}));

router.get("/hotels/:id", asyncHandler(async (req, res) => {
  sendResponse(res, await getHotel(req.params.id));
}));

router.get("/hotels/:id/availability", asyncHandler(async (req, res) => {
  const { roomTypeId, checkIn, checkOut } = req.query as Record<string, string>;
  if (!roomTypeId || !checkIn || !checkOut) throw ApiError.badRequest("roomTypeId, checkIn, checkOut are required");
  const rooms = Math.max(1, Number(req.query.rooms ?? 1));
  sendResponse(res, await roomAvailability(roomTypeId, checkIn, checkOut, rooms));
}));

router.get("/businesses", asyncHandler(async (_req, res) => {
  const businesses = await BusinessModel.find({ isActive: true }).select("name photoUrl").lean();
  sendResponse(res, businesses);
}));

router.get("/businesses/:id/branches", asyncHandler(async (req, res) => {
  const branches = await BranchModel.find({ businessId: req.params.id, isActive: true }).select("name address operatingHours timezone").lean();
  sendResponse(res, branches);
}));

router.get("/branches/:id/services", asyncHandler(async (req, res) => {
  const branch = await BranchModel.findById(req.params.id).lean();
  if (!branch) throw ApiError.notFound("Branch not found");
  const services = await ServiceModel.find({
    businessId: branch.businessId,
    isActive: true,
    $or: [{ availableBranchIds: { $size: 0 } }, { availableBranchIds: branch._id }],
  }).select("name basePrice durationMin categoryId photoUrl").lean();
  sendResponse(res, { businessId: branch.businessId, services });
}));

export default router;
