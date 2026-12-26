"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");
const study = require("../services/study.service");
const { crudController } = require("../utils/crud");

const sessions = crudController(study.sessions, { key: "session" });
const tasks = crudController(study.tasks, { key: "task" });

const addPomodoro = asyncHandler(async (req, res) => {
  const task = await study.tasks.addPomodoro(req.user.id, req.params.id);
  return ok(res, { task }, "Pomodoro logged");
});

const analytics = asyncHandler(async (req, res) => {
  const data = await study.analytics(req.user.id, req.validatedQuery || {});
  return ok(res, data, "Study analytics");
});

const subjects = asyncHandler(async (req, res) => {
  const items = await study.subjects(req.user.id);
  return ok(res, { subjects: items }, "Study subjects");
});

const topicTree = asyncHandler(async (req, res) => {
  const tree = await study.topics.tree(req.user.id);
  return ok(res, { tree }, "Topic tree");
});
const topicCreate = asyncHandler(async (req, res) => {
  const topic = await study.topics.create(req.user.id, req.body);
  return created(res, { topic }, "Topic created");
});
const topicUpdate = asyncHandler(async (req, res) => {
  const topic = await study.topics.update(req.user.id, req.params.id, req.body);
  return ok(res, { topic }, "Topic updated");
});
const topicRemove = asyncHandler(async (req, res) => {
  const removed = await study.topics.remove(req.user.id, req.params.id);
  return ok(res, { removed }, "Topic deleted");
});
const topicImport = asyncHandler(async (req, res) => {
  const count = await study.topics.import(req.user.id, req.body);
  return created(res, { created: count }, "Topics imported");
});

module.exports = {
  sessions,
  tasks,
  addPomodoro,
  analytics,
  subjects,
  topicTree,
  topicCreate,
  topicUpdate,
  topicRemove,
  topicImport,
};
