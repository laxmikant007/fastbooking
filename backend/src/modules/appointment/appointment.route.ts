import { Router } from "express";
import { AppointmentModel } from "@/models";
import { authGuard, requireRole } from "@/middlewares/auth";
import { makeList, makeGet } from "@/utils/crud";
import { STAFF_ROLES } from "@/constants/roles";

// Read-only appointment list/detail for staff (create/cancel/reschedule live in the booking module).
const router = Router();
router.use(authGuard, requireRole(...STAFF_ROLES));
router.get("/", makeList(AppointmentModel, { filterFields: ["branchId", "employeeId", "customerId", "status"] }));
router.get("/:id", makeGet(AppointmentModel));

export default router;
