"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/search.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const v = require("../validators/search.validators");

const router = Router();

router.use(authenticate);
router.get("/", validate({ query: v.query }), ctrl.search);

module.exports = router;
