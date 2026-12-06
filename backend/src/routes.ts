import { Router } from "express";
import healthRoute from "@/modules/health/health.route";

/** Aggregate API router. Each module mounts here; grows per implementation phase. */
export const apiRouter = Router();

apiRouter.use("/health", healthRoute);
