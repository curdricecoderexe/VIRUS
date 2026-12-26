"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");
const authService = require("../services/auth.service");
const tokenService = require("../services/token.service");
const { REFRESH_COOKIE } = require("../services/token.service");

function reqCtx(req) {
  return { ip: req.ip, userAgent: req.get("user-agent") || "" };
}

const csrf = asyncHandler(async (req, res) => {
  const token = tokenService.issueCsrf(res);
  return ok(res, { token }, "CSRF token issued");
});

const register = asyncHandler(async (req, res) => {
  const { user } = await authService.register(req.body);
  return created(res, { user: authService.publicUser(user) }, "Account created");
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body, reqCtx(req));
  if (result.mfaRequired) {
    return ok(res, { mfaRequired: true, mfaToken: result.mfaToken }, "2FA required");
  }
  tokenService.issueForSession(res, result.user, result.session);
  tokenService.issueCsrf(res);
  return ok(res, { user: authService.publicUser(result.user) }, "Signed in");
});

const login2fa = asyncHandler(async (req, res) => {
  const { user, session } = await authService.loginWith2fa(req.body, reqCtx(req));
  tokenService.issueForSession(res, user, session);
  tokenService.issueCsrf(res);
  return ok(res, { user: authService.publicUser(user) }, "Signed in");
});

const refresh = asyncHandler(async (req, res) => {
  const { user, session } = await authService.refresh(
    req.cookies?.[REFRESH_COOKIE],
    reqCtx(req)
  );
  tokenService.issueForSession(res, user, session);
  return ok(res, { user: authService.publicUser(user) }, "Session refreshed");
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.auth?.sessionFamily);
  tokenService.clearAuthCookies(res);
  return ok(res, null, "Signed out");
});

const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAll(req.user.id);
  tokenService.clearAuthCookies(res);
  return ok(res, null, "Signed out of all sessions");
});

const me = asyncHandler(async (req, res) => {
  const data = await authService.getMe(req.user.id);
  return ok(res, data, "Current user");
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user.id, req.body, req.auth?.sessionFamily);
  return ok(res, null, "Password updated");
});

const recoveryRequest = asyncHandler(async (req, res) => {
  const data = await authService.requestRecovery(req.body.email);
  return ok(res, data, "If that account exists, a reset link has been sent");
});

const recoveryReset = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body);
  return ok(res, null, "Password reset — sign in with your new password");
});

const listSessions = asyncHandler(async (req, res) => {
  const data = await authService.listSessions(req.user.id, req.auth?.sessionFamily);
  return ok(res, { sessions: data }, "Active sessions");
});

const revokeSession = asyncHandler(async (req, res) => {
  await authService.revokeSessionById(req.user.id, req.params.id);
  return ok(res, null, "Session revoked");
});

const mfaSetup = asyncHandler(async (req, res) => {
  const data = await authService.beginMfaSetup(req.user.id);
  return ok(res, data, "Scan the QR code, then confirm with a code");
});

const mfaEnable = asyncHandler(async (req, res) => {
  const data = await authService.enableMfa(req.user.id, req.body);
  return ok(res, data, "Two-factor authentication enabled");
});

const mfaDisable = asyncHandler(async (req, res) => {
  await authService.disableMfa(req.user.id, req.body);
  return ok(res, null, "Two-factor authentication disabled");
});

module.exports = {
  csrf,
  register,
  login,
  login2fa,
  refresh,
  logout,
  logoutAll,
  me,
  changePassword,
  recoveryRequest,
  recoveryReset,
  listSessions,
  revokeSession,
  mfaSetup,
  mfaEnable,
  mfaDisable,
};
