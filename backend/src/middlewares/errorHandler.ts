import { ErrorRequestHandler, RequestHandler } from "express";
import { StatusCodes } from "http-status-codes";
import { ZodError } from "zod";
import { ApiError } from "@/utils/apiError";
import { logger } from "@/utils/logger";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Route not found" });
};

/** Terminal error middleware. Maps ApiError, Zod, and Mongo duplicate-key to clean responses. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({ success: false, message: err.message, details: err.details });
  }
  if (err instanceof ZodError) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "Validation failed", details: err.flatten() });
  }
  if (err && (err as { code?: number }).code === 11000) {
    return res.status(StatusCodes.CONFLICT).json({ success: false, message: "Duplicate key", details: (err as { keyValue?: unknown }).keyValue });
  }
  logger.error({ err }, "Unhandled error");
  return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: "Internal server error" });
};
