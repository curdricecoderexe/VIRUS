"use strict";

/**
 * Operational error carrying an HTTP status and a stable machine code.
 * Anything thrown that is NOT an ApiError is treated as a programmer error
 * (500, generic message) by the error handler.
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} message
   * @param {object} [opts]
   * @param {string} [opts.code]   stable error code (e.g. "NOT_FOUND")
   * @param {Array}  [opts.errors] field-level detail
   * @param {boolean}[opts.expose] send message to client even in prod (default: statusCode < 500)
   */
  constructor(statusCode, message, opts = {}) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = opts.code || defaultCode(statusCode);
    this.errors = opts.errors || [];
    this.isOperational = true;
    this.expose = opts.expose ?? statusCode < 500;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(msg = "Bad request", opts) {
    return new ApiError(400, msg, { code: "BAD_REQUEST", ...opts });
  }
  static unauthorized(msg = "Not authenticated", opts) {
    return new ApiError(401, msg, { code: "UNAUTHENTICATED", ...opts });
  }
  static forbidden(msg = "Forbidden", opts) {
    return new ApiError(403, msg, { code: "FORBIDDEN", ...opts });
  }
  static notFound(msg = "Resource not found", opts) {
    return new ApiError(404, msg, { code: "NOT_FOUND", ...opts });
  }
  static conflict(msg = "Conflict", opts) {
    return new ApiError(409, msg, { code: "CONFLICT", ...opts });
  }
  static validation(errors, msg = "Validation failed") {
    return new ApiError(422, msg, { code: "VALIDATION_ERROR", errors });
  }
  static tooMany(msg = "Too many requests") {
    return new ApiError(429, msg, { code: "RATE_LIMITED" });
  }
  static internal(msg = "Something went wrong") {
    return new ApiError(500, msg, { code: "INTERNAL", expose: false });
  }
}

function defaultCode(status) {
  return (
    {
      400: "BAD_REQUEST",
      401: "UNAUTHENTICATED",
      403: "FORBIDDEN",
      404: "NOT_FOUND",
      409: "CONFLICT",
      422: "VALIDATION_ERROR",
      429: "RATE_LIMITED",
    }[status] || "INTERNAL"
  );
}

module.exports = ApiError;
