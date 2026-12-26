"use strict";

const { Router } = require("express");
const { z } = require("zod");
const ctrl = require("../controllers/activity.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { listQuery } = require("../validators/common.validators");
const { ACTIVITY_TYPES } = require("../constants");

const router = Router();

const query = listQuery.extend({
  type: z.enum(ACTIVITY_TYPES).optional(),
  from: z.string().max(40).optional(),
  to: z.string().max(40).optional(),
});

router.use(authenticate);
router.get("/", validate({ query }), ctrl.list);

module.exports = router;
