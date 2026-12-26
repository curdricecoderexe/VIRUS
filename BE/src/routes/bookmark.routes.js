"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/bookmark.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { aiLimiter } = require("../middleware/rateLimiter");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/bookmark.validators");

const router = Router();
router.use(authenticate);

router.get("/folders", ctrl.folders);

router.get("/", validate({ query: v.query }), ctrl.list);
router.post("/", validate({ body: v.create }), ctrl.create);
router.patch("/:id", validate({ params: idParam, body: v.update }), ctrl.update);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);
router.post("/:id/summarize", aiLimiter, validate({ params: idParam }), ctrl.summarize);

module.exports = router;
