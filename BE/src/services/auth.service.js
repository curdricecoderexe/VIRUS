"use strict";

const jwt = require("jsonwebtoken");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");
const User = require("../models/User");
const Session = require("../models/Session");
const tokenService = require("./token.service");
const mfaService = require("./mfa.service");
const notificationService = require("./notification.service");
const activity = require("./activity.service");
const { randomToken, sha256, safeEqual } = require("../utils/crypto");

const MFA_TOKEN_TTL = "5m";
const RECOVERY_TTL_MS = 60 * 60 * 1000; // 1 hour

function publicUser(userDoc) {
  const u = userDoc.toJSON ? userDoc.toJSON() : userDoc;
  return {
    id: u.id || String(u._id),
    email: u.email,
    name: u.name,
    role: u.role,
    avatarUrl: u.avatarUrl || "",
    handle: u.handle || null,
    preferences: u.preferences,
    aiSettings: u.aiSettings,
    mfaEnabled: !!u.mfa?.enabled,
    chatPublicKey: u.chatPublicKey || "",
  };
}

async function registrationAllowed() {
  if (env.ALLOW_REGISTRATION) return true;
  // Always allow the very first account (bootstrapping).
  const count = await User.estimatedDocumentCount();
  return count === 0;
}

// ── Registration ─────────────────────────────────────────
async function register({ name, email, password }) {
  if (!(await registrationAllowed())) {
    throw ApiError.forbidden("Registration is disabled", { code: "FORBIDDEN" });
  }
  const exists = await User.exists({ email: email.toLowerCase() });
  if (exists) throw ApiError.conflict("An account with that email already exists");

  const isFirst = (await User.estimatedDocumentCount()) === 0;
  const user = new User({
    name,
    email: email.toLowerCase(),
    role: isFirst ? "owner" : "user",
  });
  await user.setPassword(password);
  await user.save();

  await activity.record({
    user: user.id,
    type: "account.created",
    title: "Account created",
    entityType: "User",
    entityId: user.id,
  });
  logger.info({ userId: user.id, owner: isFirst }, "user registered");
  return { user };
}

// ── Login ────────────────────────────────────────────────
async function login({ email, password }, ctx = {}) {
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+passwordHash +mfa.secret +mfa.backupCodes"
  );

  // Uniform failure to avoid user enumeration / timing signal.
  const ok = user ? await user.verifyPassword(password) : false;
  if (!user || !ok) {
    throw ApiError.unauthorized("Invalid email or password", { code: "UNAUTHENTICATED" });
  }
  if (user.status !== "active") {
    throw ApiError.forbidden("Account is disabled");
  }

  if (user.mfa?.enabled) {
    const mfaToken = jwt.sign(
      { sub: String(user._id), typ: "mfa" },
      env.JWT_ACCESS_SECRET,
      { expiresIn: MFA_TOKEN_TTL }
    );
    return { mfaRequired: true, mfaToken };
  }

  const session = await finalizeLogin(user, ctx);
  return { user, session };
}

async function loginWith2fa({ mfaToken, code }, ctx = {}) {
  let payload;
  try {
    payload = jwt.verify(mfaToken, env.JWT_ACCESS_SECRET);
  } catch {
    throw ApiError.unauthorized("2FA challenge expired — sign in again");
  }
  if (payload.typ !== "mfa") throw ApiError.unauthorized("Invalid 2FA token");

  const user = await User.findById(payload.sub).select("+mfa.secret +mfa.backupCodes");
  if (!user || !user.mfa?.enabled) throw ApiError.unauthorized("2FA not enabled");

  const secret = mfaService.openSecret(user.mfa.secret);
  const totpOk = mfaService.verifyCode(secret, code, user.email);

  let used = "totp";
  if (!totpOk) {
    const idx = await mfaService.consumeBackupCode(user.mfa.backupCodes, code);
    if (idx === -1) throw ApiError.unauthorized("Invalid 2FA code");
    user.mfa.backupCodes.splice(idx, 1);
    used = "backup-code";
    await user.save();
  }

  logger.info({ userId: user.id, used }, "2fa verified");
  const session = await finalizeLogin(user, ctx);
  return { user, session };
}

async function finalizeLogin(user, ctx) {
  const session = await tokenService.createSession(user, ctx);
  user.lastLoginAt = new Date();
  await user.save();
  return session;
}

// ── Refresh / logout ─────────────────────────────────────
async function refresh(refreshToken, ctx = {}) {
  if (!refreshToken) throw ApiError.unauthorized("No session", { code: "TOKEN_EXPIRED" });
  const { session } = await tokenService.rotateSession(refreshToken, ctx);
  const user = await User.findById(session.user).select("_id role email name status");
  if (!user || user.status !== "active") {
    await tokenService.revokeSession(session.family);
    throw ApiError.unauthorized("Account unavailable");
  }
  return { user, session };
}

async function logout(family) {
  await tokenService.revokeSession(family);
}

async function logoutAll(userId, exceptFamily) {
  await tokenService.revokeAllForUser(userId, exceptFamily);
}

// ── Account ──────────────────────────────────────────────
async function getMe(userId) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.unauthorized();
  return { user: publicUser(user) };
}

async function changePassword(userId, { currentPassword, newPassword }, keepFamily) {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) throw ApiError.unauthorized();
  if (!(await user.verifyPassword(currentPassword))) {
    throw ApiError.badRequest("Current password is incorrect");
  }
  await user.setPassword(newPassword);
  await user.save();
  // Invalidate every other session.
  await tokenService.revokeAllForUser(userId, keepFamily);
  logger.info({ userId }, "password changed");
}

// ── Recovery ─────────────────────────────────────────────
async function requestRecovery(email) {
  const user = await User.findOne({ email: String(email).toLowerCase() }).select(
    "+recovery.tokenHash +recovery.expiresAt"
  );
  // Always behave the same regardless of whether the account exists.
  if (!user) return { sent: true };

  const token = randomToken(32);
  user.recovery = {
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + RECOVERY_TTL_MS),
  };
  await user.save();

  const resetUrl = `${env.corsOrigins[0]}/reset-password?token=${token}&email=${encodeURIComponent(
    user.email
  )}`;
  const result = await notificationService.deliver({
    user: user._id,
    channel: "email",
    title: "Reset your PersonalOS password",
    body: `Use this link within 1 hour:\n${resetUrl}`,
    relatedType: "recovery",
  });

  // In development, hand the link back so it can be followed without a mailer.
  return { sent: true, devPreview: result?.preview ? { resetUrl } : undefined };
}

async function resetPassword({ token, email, newPassword }) {
  const user = await User.findOne({ email: String(email).toLowerCase() }).select(
    "+passwordHash +recovery.tokenHash +recovery.expiresAt"
  );
  if (
    !user ||
    !user.recovery?.tokenHash ||
    !user.recovery.expiresAt ||
    user.recovery.expiresAt < new Date() ||
    !safeEqual(user.recovery.tokenHash, sha256(token))
  ) {
    throw ApiError.badRequest("Reset link is invalid or has expired");
  }
  await user.setPassword(newPassword);
  user.recovery = { tokenHash: undefined, expiresAt: undefined };
  await user.save();
  await tokenService.revokeAllForUser(user._id);
  logger.info({ userId: user.id }, "password reset via recovery");
}

// ── Sessions ─────────────────────────────────────────────
async function listSessions(userId, currentFamily) {
  const sessions = await Session.find({ user: userId, revokedAt: null }).sort({
    lastUsedAt: -1,
  });
  return sessions.map((s) => ({
    id: s.id,
    current: s.family === currentFamily,
    ip: s.ip,
    userAgent: s.userAgent,
    lastUsedAt: s.lastUsedAt,
    createdAt: s.createdAt,
    expiresAt: s.expiresAt,
  }));
}

async function revokeSessionById(userId, sessionId) {
  const session = await Session.findOne({ _id: sessionId, user: userId });
  if (!session) throw ApiError.notFound("Session not found");
  session.revokedAt = new Date();
  await session.save();
}

// ── MFA management ───────────────────────────────────────
async function beginMfaSetup(userId) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.unauthorized();
  const { secret, otpauthUrl, qrDataUrl } = await mfaService.generateSecret(user);
  // Stash the pending (not yet enabled) secret.
  user.mfa.secret = mfaService.sealSecret(secret);
  user.mfa.enabled = false;
  await user.save();
  return { otpauthUrl, qrDataUrl };
}

async function enableMfa(userId, { code }) {
  const user = await User.findById(userId).select("+mfa.secret +mfa.backupCodes");
  if (!user) throw ApiError.unauthorized();
  const secret = mfaService.openSecret(user.mfa.secret);
  if (!secret) throw ApiError.badRequest("Start 2FA setup first");
  if (!mfaService.verifyCode(secret, code, user.email)) {
    throw ApiError.badRequest("That code didn't match — try again");
  }
  const { plain, hashes } = await mfaService.generateBackupCodes(8);
  user.mfa.enabled = true;
  user.mfa.backupCodes = hashes;
  await user.save();
  logger.info({ userId }, "mfa enabled");
  return { backupCodes: plain };
}

async function disableMfa(userId, { password, code }) {
  const user = await User.findById(userId).select(
    "+passwordHash +mfa.secret +mfa.backupCodes"
  );
  if (!user) throw ApiError.unauthorized();
  if (!(await user.verifyPassword(password))) {
    throw ApiError.badRequest("Password is incorrect");
  }
  const secret = mfaService.openSecret(user.mfa.secret);
  const ok =
    mfaService.verifyCode(secret, code, user.email) ||
    (await mfaService.consumeBackupCode(user.mfa.backupCodes, code)) !== -1;
  if (!ok) throw ApiError.badRequest("Invalid 2FA code");

  user.mfa = { enabled: false, secret: undefined, backupCodes: [] };
  await user.save();
  logger.info({ userId }, "mfa disabled");
}

module.exports = {
  publicUser,
  register,
  login,
  loginWith2fa,
  refresh,
  logout,
  logoutAll,
  getMe,
  changePassword,
  requestRecovery,
  resetPassword,
  listSessions,
  revokeSessionById,
  beginMfaSetup,
  enableMfa,
  disableMfa,
};
