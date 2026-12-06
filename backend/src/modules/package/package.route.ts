import { Router } from "express";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { PackageModel } from "@/models";
import { authGuard, requireRole } from "@/middlewares/auth";
import { validateBody } from "@/middlewares/validate";
import { makeList, makeGet, makeCreate, makeUpdate, makeRemove } from "@/utils/crud";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { MANAGER_ROLES, STAFF_ROLES } from "@/constants/roles";
import { purchasePackage, redeemPackage } from "@/services/membership";

const pkgSchema = z.object({
  name: z.string().min(1),
  kind: z.enum(["PACKAGE", "MEMBERSHIP"]).optional(),
  serviceIds: z.array(z.string()).optional(),
  totalSessions: z.number().int().min(0),
  price: z.number().nonnegative(),
  discountPercent: z.number().min(0).max(100).optional(),
  validityDays: z.number().int().positive().optional(),
});

const router = Router();
router.use(authGuard);

// Purchase / redeem (staff or customer self-service through the portal).
router.post("/:id/purchase", requireRole(...STAFF_ROLES), validateBody(z.object({ customerId: z.string() })), asyncHandler(async (req, res) => {
  const pp = await purchasePackage(req.params.id, req.body.customerId);
  sendResponse(res, pp, StatusCodes.CREATED);
}));
router.post("/purchased/:id/redeem", requireRole(...STAFF_ROLES), validateBody(z.object({ appointmentId: z.string().optional() })), asyncHandler(async (req, res) => {
  const pp = await redeemPackage(req.params.id, req.body.appointmentId);
  sendResponse(res, pp);
}));

// Package template CRUD.
router.get("/", requireRole(...STAFF_ROLES), makeList(PackageModel, { searchFields: ["name"] }));
router.get("/:id", requireRole(...STAFF_ROLES), makeGet(PackageModel));
router.post("/", requireRole(...MANAGER_ROLES), validateBody(pkgSchema), makeCreate(PackageModel));
router.patch("/:id", requireRole(...MANAGER_ROLES), validateBody(pkgSchema.partial()), makeUpdate(PackageModel));
router.delete("/:id", requireRole(...MANAGER_ROLES), makeRemove(PackageModel));

export default router;
