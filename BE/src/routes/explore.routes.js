"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/explore.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/explore.validators");

const router = Router();
router.use(authenticate);

router.get("/stats", ctrl.stats);
router.get("/community", validate({ query: v.feedQuery }), ctrl.feed);
router.post("/community/:id/like", validate({ params: idParam }), ctrl.like);
router.post("/community/:id/save", validate({ params: idParam }), ctrl.save);

router.get("/", validate({ query: v.query }), ctrl.list);
router.post("/", validate({ body: v.create }), ctrl.create);
router.get("/:id", validate({ params: idParam }), ctrl.getOne);
router.patch("/:id", validate({ params: idParam, body: v.update }), ctrl.update);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);
router.post("/:id/checklist/:itemId/toggle", validate({ params: v.checkParams }), ctrl.check);

module.exports = router;
