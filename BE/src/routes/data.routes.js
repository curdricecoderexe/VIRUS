"use strict";

const express = require("express");
const { Router } = require("express");
const { z } = require("zod");
const ctrl = require("../controllers/data.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { dataLimiter } = require("../middleware/rateLimiter");

const router = Router();
router.use(authenticate);
router.use(dataLimiter);

router.get(
  "/export",
  validate({ query: z.object({ includeVault: z.enum(["encrypted"]).optional() }) }),
  ctrl.exportArchive
);
// Archives can exceed the 1 MB global JSON cap — parse this route at 12 MB.
router.post("/import", express.json({ limit: "12mb" }), ctrl.importArchive);

module.exports = router;
