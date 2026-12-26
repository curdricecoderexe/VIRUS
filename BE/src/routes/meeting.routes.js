"use strict";

const { Router } = require("express");
const { z } = require("zod");
const ctrl = require("../controllers/meeting.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/meeting.validators");

const router = Router();
router.use(authenticate);

router.get("/room/:slug", validate({ params: z.object({ slug: z.string().regex(/^[A-Za-z0-9_-]{6,40}$/) }) }), ctrl.room);
router.get("/", validate({ query: v.meetingQuery }), ctrl.list);
router.post("/", validate({ body: v.meetingCreate }), ctrl.create);
router.get("/:id", validate({ params: idParam }), ctrl.getOne);
router.patch("/:id", validate({ params: idParam, body: v.meetingUpdate }), ctrl.update);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);

module.exports = router;
