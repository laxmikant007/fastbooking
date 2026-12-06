import { RequestHandler } from "express";
import { verifyToken } from "@/utils/jwt";
import { ApiError } from "@/utils/apiError";
import { Role } from "@/constants/roles";

/** Require a valid Bearer token; attaches req.auth. */
export const authGuard: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next(ApiError.unauthorized("Missing bearer token"));
  try {
    req.auth = verifyToken(header.slice(7));
    next();
  } catch {
    next(ApiError.unauthorized("Invalid or expired token"));
  }
};

/** Require the authenticated user to hold one of the given roles. */
export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.auth) return next(ApiError.unauthorized());
    if (!roles.includes(req.auth.role)) return next(ApiError.forbidden("Insufficient role"));
    next();
  };
