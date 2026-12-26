"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created, noContent } = require("../utils/ApiResponse");
const projectService = require("../services/project.service");
const milestoneService = require("../services/milestone.service");
const { crudController } = require("../utils/crud");

const crud = crudController(projectService, { key: "project" });

// Richer single-project fetch (adds task/milestone counts).
const getOne = asyncHandler(async (req, res) => {
  const data = await projectService.getOneWithCounts(req.user.id, req.params.id);
  return ok(res, data, "Project");
});

const board = asyncHandler(async (req, res) => {
  const data = await projectService.board(req.user.id, req.params.id);
  return ok(res, data, "Project board");
});

const analytics = asyncHandler(async (req, res) => {
  const data = await projectService.analytics(req.user.id, req.params.id);
  return ok(res, data, "Project analytics");
});

const activity = asyncHandler(async (req, res) => {
  const items = await projectService.getActivity(req.user.id, req.params.id, req.query);
  return ok(res, { activity: items }, "Project activity");
});

// ── Milestones (nested) ──────────────────────────────────
const listMilestones = asyncHandler(async (req, res) => {
  const items = await milestoneService.list(req.user.id, req.params.id);
  return ok(res, { milestones: items }, "Milestones");
});
const addMilestone = asyncHandler(async (req, res) => {
  const m = await milestoneService.create(req.user.id, req.params.id, req.body);
  return created(res, { milestone: m }, "Milestone created");
});
const updateMilestone = asyncHandler(async (req, res) => {
  const m = await milestoneService.update(req.user.id, req.params.mid, req.body);
  return ok(res, { milestone: m }, "Milestone updated");
});
const removeMilestone = asyncHandler(async (req, res) => {
  await milestoneService.remove(req.user.id, req.params.mid);
  return noContent(res);
});

module.exports = {
  ...crud,
  getOne,
  board,
  analytics,
  activity,
  listMilestones,
  addMilestone,
  updateMilestone,
  removeMilestone,
};
