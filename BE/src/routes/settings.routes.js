"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/settings.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { aiLimiter } = require("../middleware/rateLimiter");
const v = require("../validators/settings.validators");

const router = Router();
router.use(authenticate);

router.get("/", ctrl.get);
router.patch("/profile", validate({ body: v.profile }), ctrl.profile);
router.patch("/appearance", validate({ body: v.appearance }), ctrl.appearance);
router.patch("/notifications", validate({ body: v.notifications }), ctrl.notifications);
router.patch("/ai", validate({ body: v.ai }), ctrl.ai);
router.post("/ai/test", aiLimiter, ctrl.testAi);

module.exports = router;
