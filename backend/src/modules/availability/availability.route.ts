import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { computeSlots } from "@/services/availability";

const querySchema = z.object({
  branchId: z.string(),
  serviceId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  employeeId: z.string().optional(),
});

const router = Router();

// Public: customers browse availability without logging in.
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = querySchema.parse(req.query);
    const slots = await computeSlots(q);
    sendResponse(res, { slots });
  }),
);

export default router;
