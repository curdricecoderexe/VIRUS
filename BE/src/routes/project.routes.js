"use strict";

const { Router } = require("express");
const { z } = require("zod");
const ctrl = require("../controllers/project.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam, objectId } = require("../validators/common.validators");
const v = require("../validators/project.validators");
const mv = require("../validators/milestone.validators");

const router = Router();
router.use(authenticate);

router.get("/", validate({ query: v.query }), ctrl.list);
router.post("/", validate({ body: v.create }), ctrl.create);
router.get("/:id", validate({ params: idParam }), ctrl.getOne);
router.patch("/:id", validate({ params: idParam, body: v.update }), ctrl.update);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);

router.get("/:id/board", validate({ params: idParam }), ctrl.board);
router.get("/:id/analytics", validate({ params: idParam }), ctrl.analytics);
router.get("/:id/activity", validate({ params: idParam }), ctrl.activity);

const midParam = z.object({ id: objectId, mid: objectId });
router.get("/:id/milestones", validate({ params: idParam }), ctrl.listMilestones);
router.post("/:id/milestones", validate({ params: idParam, body: mv.create }), ctrl.addMilestone);
router.patch(
  "/:id/milestones/:mid",
  validate({ params: midParam, body: mv.update }),
  ctrl.updateMilestone
);
router.delete("/:id/milestones/:mid", validate({ params: midParam }), ctrl.removeMilestone);

module.exports = router;
