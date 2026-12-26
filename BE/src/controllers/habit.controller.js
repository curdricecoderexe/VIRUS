"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const habitService = require("../services/habit.service");
const { crudController } = require("../utils/crud");

const crud = crudController(habitService, { key: "habit" });

const stats = asyncHandler(async (req, res) => {
  const data = await habitService.stats(req.user.id);
  return ok(res, data, "Consistency stats");
});

const analytics = asyncHandler(async (req, res) => {
  const data = await habitService.analytics(req.user.id);
  return ok(res, data, "Consistency analytics");
});

const check = asyncHandler(async (req, res) => {
  const { entry, habit, stats: s } = await habitService.check(
    req.user.id,
    req.params.id,
    req.body
  );
  return ok(res, { entry, habit, stats: s }, "Habit checked");
});

const uncheck = asyncHandler(async (req, res) => {
  const { habit, stats: s } = await habitService.uncheck(
    req.user.id,
    req.params.id,
    req.validatedQuery?.date
  );
  return ok(res, { habit, stats: s }, "Habit unchecked");
});

const heatmap = asyncHandler(async (req, res) => {
  const q = req.validatedQuery || {};
  const data = await habitService.heatmap(req.user.id, req.params.id, q.from, q.to);
  return ok(res, data, "Habit heatmap");
});

module.exports = { ...crud, stats, analytics, check, uncheck, heatmap };
