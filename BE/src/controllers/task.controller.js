"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created, noContent } = require("../utils/ApiResponse");
const taskService = require("../services/task.service");

const list = asyncHandler(async (req, res) => {
  const q = { ...req.validatedQuery };
  if (q.standalone === "true") q.project = null;
  const { items, meta } = await taskService.list(req.user.id, q);
  return ok(res, { tasks: items }, "Tasks", { meta });
});

const getOne = asyncHandler(async (req, res) => {
  const task = await taskService.getById(req.user.id, req.params.id);
  return ok(res, { task }, "Task");
});

const create = asyncHandler(async (req, res) => {
  const task = await taskService.create(req.user.id, req.body);
  return created(res, { task }, "Task created");
});

const update = asyncHandler(async (req, res) => {
  const task = await taskService.update(req.user.id, req.params.id, req.body);
  return ok(res, { task }, "Task updated");
});

const remove = asyncHandler(async (req, res) => {
  await taskService.remove(req.user.id, req.params.id);
  return noContent(res);
});

const move = asyncHandler(async (req, res) => {
  const task = await taskService.move(req.user.id, req.params.id, req.body);
  return ok(res, { task }, "Task moved");
});

const logTime = asyncHandler(async (req, res) => {
  const task = await taskService.logTime(req.user.id, req.params.id, req.body.minutes);
  return ok(res, { task }, "Time logged");
});

module.exports = { list, getOne, create, update, remove, move, logTime };
