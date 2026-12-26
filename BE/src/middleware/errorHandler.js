"use strict";

const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");
const env = require("../config/env");

/** Normalise well-known non-ApiError errors into ApiError. */
function normalize(err) {
  if (err instanceof ApiError) return err;

  // Mongoose validation
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors || {}).map((e) => ({
      path: e.path,
      message: e.message,
    }));
    return ApiError.validation(errors);
  }
  // Mongoose bad ObjectId
  if (err.name === "CastError") {
    return ApiError.badRequest(`Invalid ${err.path}`);
  }
  // Duplicate key
  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || {});
    return ApiError.conflict(`Duplicate value for ${fields.join(", ")}`);
  }
  // JWT
  if (err.name === "TokenExpiredError") {
    return new ApiError(401, "Token expired", { code: "TOKEN_EXPIRED" });
  }
  if (err.name === "JsonWebTokenError") {
    return new ApiError(401, "Invalid token", { code: "UNAUTHENTICATED" });
  }
  // Body parser
  if (err.type === "entity.too.large") {
    return ApiError.badRequest("Payload too large");
  }
  if (err.type === "entity.parse.failed") {
    return ApiError.badRequest("Malformed JSON body");
  }

  return new ApiError(err.statusCode || 500, err.message || "Internal error", {
    expose: false,
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const apiErr = normalize(err);

  const logPayload = {
    err: apiErr,
    reqId: req.id,
    method: req.method,
    url: req.originalUrl,
    userId: req.user?.id,
  };
  if (apiErr.statusCode >= 500) logger.error(logPayload, apiErr.message);
  else logger.warn(logPayload, apiErr.message);

  const body = {
    success: false,
    message: apiErr.expose ? apiErr.message : "Something went wrong",
    code: apiErr.code,
  };
  if (apiErr.errors?.length) body.errors = apiErr.errors;
  if (env.isDev && apiErr.statusCode >= 500) body.stack = apiErr.stack;

  res.status(apiErr.statusCode).json(body);
}

module.exports = errorHandler;
