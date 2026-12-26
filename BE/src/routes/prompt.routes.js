"use strict";

const { Router } = require("express");
const { z } = require("zod");
const ctrl = require("../controllers/prompt.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { aiLimiter } = require("../middleware/rateLimiter");
const { idParam, objectId } = require("../validators/common.validators");
const v = require("../validators/prompt.validators");

const router = Router();
router.use(authenticate);

router.post("/improve", aiLimiter, validate({ body: v.improve }), ctrl.improve);

router.get("/", validate({ query: v.query }), ctrl.list);
router.post("/", validate({ body: v.create }), ctrl.create);
router.get("/:id", validate({ params: idParam }), ctrl.getOne);
router.patch("/:id", validate({ params: idParam, body: v.update }), ctrl.update);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);

router.post("/:id/duplicate", validate({ params: idParam }), ctrl.duplicate);
router.get("/:id/versions", validate({ params: idParam }), ctrl.listVersions);
router.post("/:id/versions", validate({ params: idParam, body: v.saveVersion }), ctrl.saveVersion);
router.post(
  "/:id/restore/:v",
  validate({ params: z.object({ id: objectId, v: z.coerce.number().int().min(1) }) }),
  ctrl.restore
);

module.exports = router;
