"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const settingsService = require("../services/settings.service");

const get = asyncHandler(async (req, res) =>
  ok(res, await settingsService.get(req.user.id), "Settings")
);

const profile = asyncHandler(async (req, res) =>
  ok(res, await settingsService.updateProfile(req.user.id, req.body), "Profile updated")
);

const appearance = asyncHandler(async (req, res) =>
  ok(res, await settingsService.updateAppearance(req.user.id, req.body), "Appearance updated")
);

const notifications = asyncHandler(async (req, res) =>
  ok(res, await settingsService.updateNotifications(req.user.id, req.body), "Notifications updated")
);

const ai = asyncHandler(async (req, res) =>
  ok(res, await settingsService.updateAi(req.user.id, req.body), "AI settings updated")
);

const testAi = asyncHandler(async (req, res) =>
  ok(res, await settingsService.testAi(req.user.id), "AI connection test")
);

module.exports = { get, profile, appearance, notifications, ai, testAi };
