"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const assistantService = require("../assistant/assistant.service");
const briefingService = require("../services/briefing.service");
const aiService = require("../services/ai.service");

const chat = asyncHandler(async (req, res) => {
  const data = await assistantService.chat(req.user, req.body);
  return ok(res, data, "Assistant reply");
});

const briefing = asyncHandler(async (req, res) => {
  const [data, aiConfigured, provider] = await Promise.all([
    briefingService.build(req.user),
    aiService.hasKey(req.user.id),
    aiService.providerFor(req.user.id),
  ]);
  return ok(res, { ...data, aiConfigured, provider }, "Briefing");
});

const suggestions = asyncHandler(async (req, res) => {
  return ok(res, await assistantService.suggestions(req.user), "Suggestions");
});

module.exports = { chat, briefing, suggestions };
