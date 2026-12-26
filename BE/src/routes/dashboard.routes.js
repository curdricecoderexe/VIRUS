"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/dashboard.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const v = require("../validators/dashboard.validators");

const router = Router();

router.use(authenticate);

router.get("/", validate({ query: v.query }), ctrl.getDashboard);
router.put("/layout", validate({ body: v.saveLayout }), ctrl.saveLayout);

module.exports = router;
