"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/analytics.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const v = require("../validators/analytics.validators");

const router = Router();
router.use(authenticate);

router.get("/overview", validate({ query: v.overview }), ctrl.overview);
router.get("/github", ctrl.github);
router.get("/heatmap/:kind", validate({ params: v.heatmapParam }), ctrl.heatmap);
router.get("/:metric", validate({ params: v.metricParam, query: v.seriesQuery }), ctrl.metric);

module.exports = router;
