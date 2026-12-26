"use strict";

const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const Session = require("../models/Session");
const ApiError = require("../utils/ApiError");

const ACCESS_COOKIE = "pos_at";
const REFRESH_COOKIE = "pos_rt";
const CSRF_COOKIE = "pos_csrf";

const REFRESH_PATH = "/api/auth";

/** Parse "15m" / "30d" / "3600" into milliseconds. */
function ms(ttl) {
  const m = /^(\d+)([smhd])?$/.exec(String(ttl).trim());
  if (!m) return 0;
  const n = Number(m[1]);
  return n * ({ s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[m[2]] || 1e3);
}

function baseCookie(maxAgeMs) {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    domain: env.COOKIE_DOMAIN || undefined,
    maxAge: maxAgeMs,
  };
}

// ── Access token ─────────────────────────────────────────
function signAccess(user, session) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, fam: session.family },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.ACCESS_TOKEN_TTL }
  );
}

// ── Refresh token ────────────────────────────────────────
function signRefresh(user, session) {
  return jwt.sign(
    { sub: String(user._id), fam: session.family, jti: session.jti },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.REFRESH_TOKEN_TTL }
  );
}

function verifyRefresh(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET);
}

// ── Session lifecycle ────────────────────────────────────
async function createSession(user, { ip, userAgent } = {}) {
  const session = await Session.create({
    user: user._id,
    family: crypto.randomUUID(),
    jti: crypto.randomUUID(),
    ip: ip || "",
    userAgent: userAgent || "",
    expiresAt: new Date(Date.now() + ms(env.REFRESH_TOKEN_TTL)),
  });
  return session;
}

/**
 * Validate a presented refresh token and rotate it.
 * Reuse of a retired jti → revoke the whole family.
 * @returns {Promise<{ session, user }>}  (user is a lean-ish doc for signing)
 */
async function rotateSession(refreshToken, ctx = {}) {
  let payload;
  try {
    payload = verifyRefresh(refreshToken);
  } catch {
    throw ApiError.unauthorized("Invalid session", { code: "UNAUTHENTICATED" });
  }

  const session = await Session.findOne({ family: payload.fam });
  if (!session || !session.isActive()) {
    throw ApiError.unauthorized("Session expired", { code: "TOKEN_EXPIRED" });
  }

  if (session.jti !== payload.jti) {
    // Replay of an old token — burn the family.
    session.revokedAt = new Date();
    await session.save();
    throw ApiError.unauthorized("Session revoked", { code: "UNAUTHENTICATED" });
  }

  session.jti = crypto.randomUUID();
  session.lastUsedAt = new Date();
  if (ctx.ip) session.ip = ctx.ip;
  if (ctx.userAgent) session.userAgent = ctx.userAgent;
  await session.save();

  return { session };
}

async function revokeSession(family) {
  if (!family) return;
  await Session.updateOne(
    { family, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

async function revokeAllForUser(userId, exceptFamily) {
  const filter = { user: userId, revokedAt: null };
  if (exceptFamily) filter.family = { $ne: exceptFamily };
  await Session.updateMany(filter, { $set: { revokedAt: new Date() } });
}

// ── Cookie helpers ───────────────────────────────────────
function setAuthCookies(res, { accessToken, refreshToken }) {
  res.cookie(ACCESS_COOKIE, accessToken, baseCookie(ms(env.ACCESS_TOKEN_TTL)));
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...baseCookie(ms(env.REFRESH_TOKEN_TTL)),
    path: REFRESH_PATH,
  });
}

function issueCsrf(res) {
  const token = crypto.randomBytes(24).toString("hex");
  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false, // must be readable by the SPA
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    domain: env.COOKIE_DOMAIN || undefined,
    maxAge: ms(env.REFRESH_TOKEN_TTL),
  });
  return token;
}

function clearAuthCookies(res) {
  const opts = { domain: env.COOKIE_DOMAIN || undefined };
  res.clearCookie(ACCESS_COOKIE, opts);
  res.clearCookie(REFRESH_COOKIE, { ...opts, path: REFRESH_PATH });
  res.clearCookie(CSRF_COOKIE, opts);
}

/** Issue a fresh access+refresh pair for a session and set cookies. */
function issueForSession(res, user, session) {
  const accessToken = signAccess(user, session);
  const refreshToken = signRefresh(user, session);
  setAuthCookies(res, { accessToken, refreshToken });
  return { accessToken, refreshToken };
}

module.exports = {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  CSRF_COOKIE,
  ms,
  signAccess,
  signRefresh,
  verifyRefresh,
  createSession,
  rotateSession,
  revokeSession,
  revokeAllForUser,
  setAuthCookies,
  clearAuthCookies,
  issueCsrf,
  issueForSession,
};
