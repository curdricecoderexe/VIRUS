"use strict";

const ApiError = require("../utils/ApiError");
const { CSRF_COOKIE } = require("../services/token.service");
const { safeEqual } = require("../utils/crypto");
const env = require("../config/env");

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Double-submit-cookie CSRF guard for cookie-authenticated requests.
 * The SPA reads the (non-httpOnly) `pos_csrf` cookie and echoes it back in the
 * `X-CSRF-Token` header on every mutating request. `SameSite=Lax` on the auth
 * cookies is the first line of defence; this is the second.
 *
 * Exempt: safe methods, and requests with no cookie auth (pure Bearer / server
 * -to-server), and the CSRF-bootstrap + refresh endpoints.
 */
const EXEMPT_PATHS = new Set([
  "/api/auth/csrf",
  "/api/auth/login",
  "/api/auth/login/2fa",
  "/api/auth/refresh",
  "/api/auth/register",
  "/api/auth/recovery/request",
  "/api/auth/recovery/reset",
]);

function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  if (EXEMPT_PATHS.has(req.path)) return next();
  if (env.isTest) return next();

  // Only enforce when the request is actually authenticated via cookie.
  const hasAuthCookie = !!req.cookies?.pos_at || !!req.cookies?.pos_rt;
  if (!hasAuthCookie) return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.get("x-csrf-token");

  if (!cookieToken || !headerToken || !safeEqual(cookieToken, headerToken)) {
    return next(
      new ApiError(403, "Invalid or missing CSRF token", { code: "CSRF_FAILED" })
    );
  }
  next();
}

module.exports = csrfProtection;
