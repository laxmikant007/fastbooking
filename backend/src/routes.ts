import { Router } from "express";
import healthRoute from "@/modules/health/health.route";
import authRoute from "@/modules/auth/auth.route";

/** Aggregate API router. Each module mounts here; grows per implementation phase. */
export const apiRouter = Router();

apiRouter.use("/health", healthRoute);
apiRouter.use("/auth", authRoute);
