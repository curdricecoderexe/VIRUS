"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/note.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { aiLimiter } = require("../middleware/rateLimiter");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/note.validators");

const router = Router();
router.use(authenticate);

router.get("/graph", ctrl.graph);
router.get("/folders", ctrl.folders);
router.post("/ask", aiLimiter, validate({ body: v.ask }), ctrl.ask);

router.get("/", validate({ query: v.query }), ctrl.list);
router.post("/", validate({ body: v.create }), ctrl.create);
router.get("/:id", validate({ params: idParam }), ctrl.getOne);
router.patch("/:id", validate({ params: idParam, body: v.update }), ctrl.update);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);
router.get("/:id/backlinks", validate({ params: idParam }), ctrl.backlinks);

module.exports = router;
