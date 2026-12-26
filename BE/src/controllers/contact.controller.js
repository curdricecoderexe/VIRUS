"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created, noContent } = require("../utils/ApiResponse");
const service = require("../services/contact.service");
const { crudController } = require("../utils/crud");

const crud = crudController(service, { key: "contact" });

const getOne = asyncHandler(async (req, res) => {
  const data = await service.getContact(req.user.id, req.params.id);
  return ok(res, data, "Contact");
});

const remove = asyncHandler(async (req, res) => {
  await service.removeContact(req.user.id, req.params.id);
  return noContent(res);
});

// ── Interactions ─────────────────────────────────────────
const listInteractions = asyncHandler(async (req, res) => {
  const { items, meta } = await service.listInteractions(req.user.id, req.validatedQuery);
  return ok(res, { interactions: items }, "Interactions", { meta });
});

const createInteraction = asyncHandler(async (req, res) => {
  const it = await service.createInteraction(req.user.id, req.body);
  return created(res, { interaction: it }, "Interaction logged");
});

const updateInteraction = asyncHandler(async (req, res) => {
  const it = await service.updateInteraction(req.user.id, req.params.id, req.body);
  return ok(res, { interaction: it }, "Interaction updated");
});

const removeInteraction = asyncHandler(async (req, res) => {
  await service.removeInteraction(req.user.id, req.params.id);
  return noContent(res);
});

const timeline = asyncHandler(async (req, res) => {
  const data = await service.timeline(req.user.id, req.validatedQuery || {});
  return ok(res, data, "Interaction timeline");
});

module.exports = {
  ...crud,
  getOne,
  remove,
  listInteractions,
  createInteraction,
  updateInteraction,
  removeInteraction,
  timeline,
};
