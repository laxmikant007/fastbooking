import { RequestHandler } from "express";
import { ZodSchema } from "zod";

/** Validate (and coerce) req.body against a zod schema; replaces body with the parsed value. */
export const validateBody =
  (schema: ZodSchema): RequestHandler =>
  (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return next(parsed.error);
    req.body = parsed.data;
    next();
  };

/** Validate req.query; stores the parsed, typed value on res.locals.query. */
export const validateQuery =
  (schema: ZodSchema): RequestHandler =>
  (req, res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) return next(parsed.error);
    res.locals.query = parsed.data;
    next();
  };
