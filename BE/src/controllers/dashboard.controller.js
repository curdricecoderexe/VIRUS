"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const User = require("../models/User");
const dashboardService = require("../services/dashboard.service");

const getDashboard = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.unauthorized();
  const data = await dashboardService.getDashboard(
    user,
    req.validatedQuery?.widgets
  );
  return ok(res, data, "Dashboard");
});

const saveLayout = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.unauthorized();
  const layout = await dashboardService.saveLayout(user, req.body.layout);
  if (!layout) throw ApiError.badRequest("Invalid layout");
  return ok(res, { layout }, "Layout saved");
});

module.exports = { getDashboard, saveLayout };
