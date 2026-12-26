"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const analytics = require("../services/analytics.service");

const overview = asyncHandler(async (req, res) => {
  const data = await analytics.overview(req.user.id, req.validatedQuery?.grain);
  return ok(res, data, "Analytics overview");
});

const metric = asyncHandler(async (req, res) => {
  const data = await analytics.series(req.user.id, req.params.metric, req.validatedQuery || {});
  return ok(res, data, "Metric series");
});

const heatmap = asyncHandler(async (req, res) => {
  const data = await analytics.heatmap(req.user.id, req.params.kind);
  return ok(res, data, "Heatmap");
});

const github = asyncHandler(async (req, res) => {
  return ok(res, await analytics.github(req.user.id), "GitHub analytics");
});

module.exports = { overview, metric, heatmap, github };
