"use strict";

const jwt = require("jsonwebtoken");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const User = require("../models/User");

const ACCESS_COOKIE = "pos_at";

function readToken(req) {
  if (req.cookies?.[ACCESS_COOKIE]) return req.cookies[ACCESS_COOKIE];
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);
  return null;
}

/**
 * Verify a raw access token and load its user. Shared by the HTTP
 * `authenticate`/`optionalAuth` middleware below and the Socket.IO handshake
 * auth (BE/src/realtime/socket.js) — one place that knows how a token maps to
 * a session, so the socket layer can't drift from the HTTP auth rules.
 * Throws (jwt.verify's errors, normalised by errorHandler) on an invalid/expired
 * token; returns `null` if the token is structurally fine but the account
 * isn't usable (missing/disabled).
 */
async function verifyAccessToken(token) {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
  const user = await User.findById(payload.sub)
    .select("_id role email name status")
    .lean();
  if (!user || user.status !== "active") return null;
  return {
    user: {
      id: String(user._id),
      role: user.role,
      email: user.email,
      name: user.name,
    },
    auth: { jti: payload.jti, sessionFamily: payload.fam },
  };
}

/**
 * Require a valid access token. Attaches a lean req.user:
 * { id, role, email, name }.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const token = readToken(req);
  if (!token) throw ApiError.unauthorized();

  const result = await verifyAccessToken(token);
  if (!result) throw ApiError.unauthorized("Account unavailable");

  req.user = result.user;
  req.auth = result.auth;
  next();
});

/** Attach req.user when a valid token is present; never throws for anon. */
const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = readToken(req);
  if (!token) return next();
  try {
    const result = await verifyAccessToken(token);
    if (result) req.user = result.user;
  } catch {
    /* ignore — treat as anonymous */
  }
  next();
});

module.exports = { authenticate, optionalAuth, verifyAccessToken, ACCESS_COOKIE };
