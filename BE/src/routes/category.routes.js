"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/category.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/category.validators");

const router = Router();

router.use(authenticate);

router.get("/", validate({ query: v.listQuery }), ctrl.list);
router.post("/", validate({ body: v.create }), ctrl.create);
router.patch("/:id", validate({ params: idParam, body: v.update }), ctrl.update);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);

module.exports = router;
