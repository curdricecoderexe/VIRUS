"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/reminder.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/reminder.validators");

const router = Router();
router.use(authenticate);

router.get("/", validate({ query: v.query }), ctrl.list);
router.post("/", validate({ body: v.create }), ctrl.create);
router.patch("/:id", validate({ params: idParam, body: v.update }), ctrl.update);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);

router.post("/:id/complete", validate({ params: idParam }), ctrl.complete);
router.post("/:id/snooze", validate({ params: idParam, body: v.snooze }), ctrl.snooze);
router.post("/:id/cancel", validate({ params: idParam }), ctrl.cancel);

module.exports = router;
