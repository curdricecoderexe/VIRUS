"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/task.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/task.validators");

const router = Router();
router.use(authenticate);

router.get("/", validate({ query: v.query }), ctrl.list);
router.post("/", validate({ body: v.create }), ctrl.create);
router.get("/:id", validate({ params: idParam }), ctrl.getOne);
router.patch("/:id", validate({ params: idParam, body: v.update }), ctrl.update);
router.patch("/:id/move", validate({ params: idParam, body: v.move }), ctrl.move);
router.post("/:id/time", validate({ params: idParam, body: v.time }), ctrl.logTime);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);

module.exports = router;
