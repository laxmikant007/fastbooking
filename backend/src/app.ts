import express, { Express } from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { apiRouter } from "@/routes";
import { mountSwagger } from "@/config/swagger";
import { errorHandler, notFoundHandler } from "@/middlewares/errorHandler";

/**
 * Build the Express app (no listen) so tests can import it directly.
 * The payment webhook route needs the raw body, so it is registered with
 * express.raw BEFORE the global json parser (see payment module).
 */
export function buildApp(): Express {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));

  // Raw body only for provider webhooks (signature verification needs the exact bytes).
  app.use("/api/payment/webhook", express.raw({ type: "*/*" }));

  app.use(express.json({ limit: "1mb" }));
  app.use(rateLimit({ windowMs: 60_000, max: 300, standardHeaders: true, legacyHeaders: false }));

  mountSwagger(app);
  app.use("/api", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
