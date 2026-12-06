import { Router } from "express";
import healthRoute from "@/modules/health/health.route";
import authRoute from "@/modules/auth/auth.route";
import businessRoute from "@/modules/business/business.route";
import branchRoute from "@/modules/branch/branch.route";
import serviceRoute from "@/modules/service/service.route";
import employeeRoute from "@/modules/employee/employee.route";
import resourceRoute from "@/modules/resource/resource.route";
import customerRoute from "@/modules/customer/customer.route";
import availabilityRoute from "@/modules/availability/availability.route";
import bookingRoute from "@/modules/booking/booking.route";
import { paymentRouter, webhookRouter } from "@/modules/payment/payment.route";
import packageRoute from "@/modules/package/package.route";
import reportRoute from "@/modules/report/report.route";
import dashboardRoute from "@/modules/dashboard/dashboard.route";
import waitlistRoute from "@/modules/waitlist/waitlist.route";
import auditRoute from "@/modules/audit/audit.route";

/** Aggregate API router. Each module mounts here; grows per implementation phase. */
export const apiRouter = Router();

apiRouter.use("/health", healthRoute);
apiRouter.use("/auth", authRoute);
apiRouter.use("/businesses", businessRoute);
apiRouter.use("/branches", branchRoute);
apiRouter.use("/services", serviceRoute);
apiRouter.use("/employees", employeeRoute);
apiRouter.use("/resources", resourceRoute);
apiRouter.use("/customers", customerRoute);
apiRouter.use("/availability", availabilityRoute);
apiRouter.use("/bookings", bookingRoute);
apiRouter.use("/payments", paymentRouter);
apiRouter.use("/payment/webhook", webhookRouter);
apiRouter.use("/packages", packageRoute);
apiRouter.use("/reports", reportRoute);
apiRouter.use("/dashboard", dashboardRoute);
apiRouter.use("/waitlist", waitlistRoute);
apiRouter.use("/audit", auditRoute);
