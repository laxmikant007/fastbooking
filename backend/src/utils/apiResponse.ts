import { Response } from "express";
import { StatusCodes } from "http-status-codes";

/** Uniform success envelope: { success: true, data, ...meta }. */
export function sendResponse<T>(res: Response, data: T, status: number = StatusCodes.OK, meta?: Record<string, unknown>) {
  return res.status(status).json({ success: true, data, ...(meta ?? {}) });
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}
