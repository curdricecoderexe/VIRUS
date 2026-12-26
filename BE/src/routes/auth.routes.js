"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/auth.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiter");
const v = require("../validators/auth.validators");

const router = Router();

// ── Public ───────────────────────────────────────────────
router.get("/csrf", ctrl.csrf);
router.post("/register", authLimiter, validate({ body: v.register }), ctrl.register);
router.post("/login", authLimiter, validate({ body: v.login }), ctrl.login);
router.post("/login/2fa", authLimiter, validate({ body: v.login2fa }), ctrl.login2fa);
router.post("/refresh", ctrl.refresh);
router.post(
  "/recovery/request",
  authLimiter,
  validate({ body: v.recoveryRequest }),
  ctrl.recoveryRequest
);
router.post(
  "/recovery/reset",
  authLimiter,
  validate({ body: v.recoveryReset }),
  ctrl.recoveryReset
);

// ── Authenticated ────────────────────────────────────────
router.use(authenticate);

router.get("/me", ctrl.me);
router.post("/logout", ctrl.logout);
router.post("/logout-all", ctrl.logoutAll);
router.patch("/password", validate({ body: v.changePassword }), ctrl.changePassword);

router.get("/sessions", ctrl.listSessions);
router.delete("/sessions/:id", ctrl.revokeSession);

router.post("/mfa/setup", ctrl.mfaSetup);
router.post("/mfa/enable", validate({ body: v.mfaEnable }), ctrl.mfaEnable);
router.post("/mfa/disable", validate({ body: v.mfaDisable }), ctrl.mfaDisable);

module.exports = router;
