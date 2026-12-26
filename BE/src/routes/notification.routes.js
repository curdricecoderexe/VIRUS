"use strict";

const { Router } = require("express");
const { z } = require("zod");
const ctrl = require("../controllers/notification.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { listQuery, idParam } = require("../validators/common.validators");

const router = Router();

router.use(authenticate);

router.get(
  "/",
  validate({ query: listQuery.extend({ unread: z.string().optional() }) }),
  ctrl.list
);
router.post("/read-all", ctrl.markAllRead);
router.post("/:id/read", validate({ params: idParam }), ctrl.markRead);

module.exports = router;
