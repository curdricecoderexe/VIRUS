"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");
const service = require("../services/chat.service");

const listConversations = asyncHandler(async (req, res) => {
  const items = await service.listConversations(req.user.id);
  return ok(res, { conversations: items }, "Conversations");
});

const startConversation = asyncHandler(async (req, res) => {
  const convo = await service.startConversation(req.user.id, req.body.peerUserId);
  return created(res, { conversation: convo }, "Conversation ready");
});

const listMessages = asyncHandler(async (req, res) => {
  const { items, meta } = await service.listMessages(
    req.user.id,
    req.params.id,
    req.validatedQuery || {}
  );
  return ok(res, { messages: items }, "Messages", { meta });
});

const sendMessage = asyncHandler(async (req, res) => {
  const msg = await service.sendMessage(req.user.id, req.params.id, req.body);
  // Push to any other connected participant. Persistence above is the source
  // of truth; this is purely a live-update convenience.
  req.app.get("io")?.to(`conv:${req.params.id}`).emit("message:new", msg);
  return created(res, { message: msg }, "Message sent");
});

module.exports = { listConversations, startConversation, listMessages, sendMessage };
