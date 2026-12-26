"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, noContent } = require("../utils/ApiResponse");
const notificationService = require("../services/notification.service");

const list = asyncHandler(async (req, res) => {
  const { items, meta } = await notificationService.list(
    req.user.id,
    req.validatedQuery || req.query
  );
  const unread = await notificationService.unreadCount(req.user.id);
  return ok(res, { notifications: items, unread }, "Notifications", { meta });
});

const markRead = asyncHandler(async (req, res) => {
  await notificationService.markRead(req.user.id, req.params.id);
  return ok(res, null, "Marked read");
});

const markAllRead = asyncHandler(async (req, res) => {
  await notificationService.markAllRead(req.user.id);
  return noContent(res);
});

module.exports = { list, markRead, markAllRead };
