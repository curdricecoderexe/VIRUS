"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/connection.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { connectionLimiter } = require("../middleware/rateLimiter");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/connection.validators");

const router = Router();
router.use(authenticate);

router.get("/", validate({ query: v.connectionQuery }), ctrl.list);
router.post("/", connectionLimiter, validate({ body: v.connectionCreate }), ctrl.create);
router.get("/:id", validate({ params: idParam }), ctrl.getOne);
router.patch(
  "/:id",
  validate({ params: idParam, body: v.connectionRespond }),
  ctrl.respond
);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);

module.exports = router;
