import { Router } from "express";
import { authGuard, requireRole } from "@/middlewares/auth";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { STAFF_ROLES } from "@/constants/roles";
import { getDashboard, getTrends } from "@/services/dashboard";

const router = Router();
router.use(authGuard, requireRole(...STAFF_ROLES));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const data = await getDashboard(req, {
      from: req.query.from ? new Date(req.query.from as string) : undefined,
      to: req.query.to ? new Date(req.query.to as string) : undefined,
      branchId: req.query.branchId as string | undefined,
    });
    sendResponse(res, data);
  }),
);

router.get(
  "/trends",
  asyncHandler(async (req, res) => {
    const days = Math.min(90, Math.max(7, Number(req.query.days ?? 7)));
    sendResponse(res, await getTrends(req, days));
  }),
);

export default router;
