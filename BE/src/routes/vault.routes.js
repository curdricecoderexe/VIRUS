"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/vault.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { vaultLimiter } = require("../middleware/rateLimiter");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/vault.validators");

const router = Router();
router.use(authenticate);

// Key lifecycle — rate-limited (passphrase brute-force resistance).
router.get("/status", ctrl.status);
router.post("/setup", vaultLimiter, validate({ body: v.setup }), ctrl.setup);
router.post("/unlock", vaultLimiter, validate({ body: v.unlock }), ctrl.unlock);
router.post("/lock", ctrl.lock);
router.post(
  "/passphrase",
  vaultLimiter,
  validate({ body: v.changePassphrase }),
  ctrl.changePassphrase
);

// Stateless password tools.
router.post("/generate", validate({ body: v.generate }), ctrl.generate);
router.post("/strength", validate({ body: v.strength }), ctrl.strength);

// Items — reads return metadata only; reveal + writes need an unlocked vault.
router.get("/", validate({ query: v.query }), ctrl.list);
router.post("/", validate({ body: v.create }), ctrl.create);
router.get("/:id/reveal", validate({ params: idParam }), ctrl.reveal);
router.patch("/:id", validate({ params: idParam, body: v.update }), ctrl.update);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);

module.exports = router;
