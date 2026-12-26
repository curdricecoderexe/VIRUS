"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/habit.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/habit.validators");

const router = Router();
router.use(authenticate);

router.get("/stats", ctrl.stats);
router.get("/analytics", ctrl.analytics);

router.get("/", validate({ query: v.query }), ctrl.list);
router.post("/", validate({ body: v.create }), ctrl.create);
router.patch("/:id", validate({ params: idParam, body: v.update }), ctrl.update);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);

router.post("/:id/check", validate({ params: idParam, body: v.check }), ctrl.check);
router.delete(
  "/:id/check",
  validate({ params: idParam, query: v.uncheckQuery }),
  ctrl.uncheck
);
router.get(
  "/:id/heatmap",
  validate({ params: idParam, query: v.heatmapQuery }),
  ctrl.heatmap
);

module.exports = router;
