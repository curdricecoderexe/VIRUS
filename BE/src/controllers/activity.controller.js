"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const activityService = require("../services/activity.service");

const list = asyncHandler(async (req, res) => {
  const { items, meta } = await activityService.list(
    req.user.id,
    req.validatedQuery || req.query
  );
  return ok(res, { activity: items }, "Activity timeline", { meta });
});

module.exports = { list };
