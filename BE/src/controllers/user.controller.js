"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const service = require("../services/user.service");
const authService = require("../services/auth.service");

const updateChatKey = asyncHandler(async (req, res) => {
  const user = await service.updateChatKey(req.user.id, req.body.chatPublicKey);
  return ok(res, { user: authService.publicUser(user) }, "Chat key saved");
});

module.exports = { updateChatKey };
