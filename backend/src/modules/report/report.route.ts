import { Router } from "express";
import { authGuard, requireRole } from "@/middlewares/auth";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { toCsv } from "@/utils/csv";
import { Role, MANAGER_ROLES } from "@/constants/roles";
import * as reports from "@/services/reports";

const router = Router();
router.use(authGuard, requireRole(...MANAGER_ROLES));

function range(req: Parameters<typeof asyncHandler>[0] extends never ? never : import("express").Request) {
  const businessId = req.auth!.role === Role.SUPER_ADMIN ? (req.query.businessId as string) : req.auth!.businessId!;
  return {
    businessId,
    from: req.query.from ? new Date(req.query.from as string) : undefined,
    to: req.query.to ? new Date(req.query.to as string) : undefined,
    branchId: req.query.branchId as string | undefined,
  };
}

const report = (fn: (r: ReturnType<typeof range>) => Promise<Record<string, unknown>[] | object>) =>
  asyncHandler(async (req, res) => {
    const rows = await fn(range(req));
    if (req.query.format === "csv" && Array.isArray(rows)) {
      res.header("Content-Type", "text/csv").attachment("report.csv").send(toCsv(rows as Record<string, unknown>[]));
      return;
    }
    sendResponse(res, rows);
  });

router.get("/revenue", report(reports.revenueByBranch));
router.get("/service-popularity", report(reports.servicePopularity));
router.get("/employee-utilization", report(reports.employeeUtilization));
router.get("/completion", report(reports.completionRates));
router.get("/outstanding", report(reports.outstandingPayments));

export default router;
