import { Router } from "express";
import { BusinessModel, BranchModel, ServiceModel } from "@/models";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { ApiError } from "@/utils/apiError";

/** Unauthenticated discovery endpoints for the public booking portal. */
const router = Router();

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
