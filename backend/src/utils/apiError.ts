import { StatusCodes } from "http-status-codes";

/** Operational error carrying an HTTP status; thrown by services/controllers. */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly details?: unknown;
  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
  static badRequest(msg: string, details?: unknown) { return new ApiError(StatusCodes.BAD_REQUEST, msg, details); }
  static unauthorized(msg = "Unauthorized") { return new ApiError(StatusCodes.UNAUTHORIZED, msg); }
  static forbidden(msg = "Forbidden") { return new ApiError(StatusCodes.FORBIDDEN, msg); }
  static notFound(msg = "Not found") { return new ApiError(StatusCodes.NOT_FOUND, msg); }
  static conflict(msg = "Conflict", details?: unknown) { return new ApiError(StatusCodes.CONFLICT, msg, details); }
}
