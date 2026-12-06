import { Router } from "express";
import { AuditLogModel } from "@/models";
import { authGuard, requireRole } from "@/middlewares/auth";
import { makeList } from "@/utils/crud";
import { MANAGER_ROLES } from "@/constants/roles";

// Read-only audit trail for managers and above.
const router = Router();
router.use(authGuard, requireRole(...MANAGER_ROLES));
router.get("/", makeList(AuditLogModel, { filterFields: ["action", "resource", "actorId"] }));

export default router;
