"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");
const service = require("../services/prompt.service");
const { crudController } = require("../utils/crud");

const crud = crudController(service, { key: "prompt" });

const update = asyncHandler(async (req, res) => {
  const p = await service.update(req.user.id, req.params.id, req.body);
  return ok(res, { prompt: p }, "Prompt updated");
});

const saveVersion = asyncHandler(async (req, res) => {
  const p = await service.saveVersion(req.user.id, req.params.id, req.body);
  return created(res, { prompt: p }, "Version saved");
});

const listVersions = asyncHandler(async (req, res) => {
  const versions = await service.listVersions(req.user.id, req.params.id);
  return ok(res, { versions }, "Versions");
});

const restore = asyncHandler(async (req, res) => {
  const p = await service.restore(req.user.id, req.params.id, Number(req.params.v));
  return ok(res, { prompt: p }, `Restored from v${req.params.v}`);
});

const duplicate = asyncHandler(async (req, res) => {
  const p = await service.duplicate(req.user.id, req.params.id);
  return created(res, { prompt: p }, "Prompt duplicated");
});

const improve = asyncHandler(async (req, res) => {
  const data = await service.improve(req.user.id, req.body);
  return ok(res, data, "Improvement suggestions");
});

module.exports = {
  ...crud,
  update,
  saveVersion,
  listVersions,
  restore,
  duplicate,
  improve,
};
