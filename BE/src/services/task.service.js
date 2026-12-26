"use strict";

const Task = require("../models/Task");
const Project = require("../models/Project");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const { crudService } = require("../utils/crud");

const base = crudService(Task, {
  searchFields: ["title", "description"],
  allowedFilters: {
    status: {},
    priority: {},
    project: {},
    tag: { field: "tags", array: true },
  },
  defaultSort: "order",
  titleField: "title",
});

/** list, with `standalone` support (project === null) and due-date shortcuts. */
async function list(userId, query = {}) {
  const extra = {};
  if (query.standalone === "true" || query.project === null) extra.project = null;
  if (query.due === "overdue") {
    extra.dueDate = { $lt: new Date(new Date().setHours(0, 0, 0, 0)) };
    extra.status = extra.status || { $ne: "DONE" };
  }
  if (query.due === "today") {
    extra.dueDate = {
      $gte: new Date(new Date().setHours(0, 0, 0, 0)),
      $lte: new Date(new Date().setHours(23, 59, 59, 999)),
    };
  }
  return base.list(userId, query, extra);
}

/** Recompute Project.progress = % of its tasks that are DONE. */
async function recomputeProgress(projectId) {
  if (!projectId) return;
  const [total, done] = await Promise.all([
    Task.countDocuments({ project: projectId }),
    Task.countDocuments({ project: projectId, status: "DONE" }),
  ]);
  const progress = total ? Math.round((done / total) * 100) : 0;
  await Project.updateOne({ _id: projectId }, { $set: { progress } });
  return progress;
}

function applyStatusSideEffects(task, prevStatus) {
  if (task.status === "DONE" && prevStatus !== "DONE") {
    task.completedAt = new Date();
    return "task.completed";
  }
  if (task.status !== "DONE" && prevStatus === "DONE") {
    task.completedAt = undefined;
    return "task.reopened";
  }
  return null;
}

async function create(userId, data) {
  if (data.project === "") data.project = null;
  if (data.project) {
    const owns = await Project.exists({ _id: data.project, user: userId });
    if (!owns) throw ApiError.badRequest("Unknown project");
    // place at the end of its column
    const last = await Task.findOne({ project: data.project, status: data.status || "TODO" })
      .sort({ order: -1 })
      .select("order");
    data.order = (last?.order ?? -1) + 1;
  }
  const task = await Task.create({ ...data, user: userId });
  if (task.status === "DONE") {
    task.completedAt = new Date();
    await task.save();
  }
  await activity.record({
    user: userId,
    type: "task.created",
    entityType: "Task",
    entityId: task._id,
    title: task.title,
    meta: { project: task.project ? String(task.project) : null },
  });
  await recomputeProgress(task.project);
  return task;
}

async function update(userId, id, data) {
  if (data.project === "") data.project = null;
  const task = await base.getById(userId, id);
  const prevStatus = task.status;
  const prevProject = task.project ? String(task.project) : null;

  Object.assign(task, data);
  const statusEvent = applyStatusSideEffects(task, prevStatus);
  await task.save();

  await activity.record({
    user: userId,
    type: statusEvent || "task.updated",
    entityType: "Task",
    entityId: task._id,
    title: task.title,
    meta: { project: task.project ? String(task.project) : null },
  });

  await recomputeProgress(task.project);
  if (prevProject && prevProject !== String(task.project)) {
    await recomputeProgress(prevProject);
  }
  return task;
}

async function remove(userId, id) {
  const task = await base.getById(userId, id);
  const projectId = task.project;
  await task.deleteOne();
  await recomputeProgress(projectId);
  return true;
}

/** Kanban move: set status + integer rank, shifting siblings. */
async function move(userId, id, { status, order }) {
  const task = await base.getById(userId, id);
  const prevStatus = task.status;
  const targetStatus = status || prevStatus;

  const scope = task.project
    ? { project: task.project }
    : { user: userId, project: null };

  // Make room at the target position.
  await Task.updateMany(
    { ...scope, status: targetStatus, order: { $gte: order }, _id: { $ne: task._id } },
    { $inc: { order: 1 } }
  );

  task.status = targetStatus;
  task.order = order;
  const statusEvent = applyStatusSideEffects(task, prevStatus);
  await task.save();

  if (statusEvent) {
    await activity.record({
      user: userId,
      type: statusEvent,
      entityType: "Task",
      entityId: task._id,
      title: task.title,
      meta: { project: task.project ? String(task.project) : null },
    });
  }
  await recomputeProgress(task.project);
  return task;
}

async function logTime(userId, id, minutes) {
  const task = await base.getById(userId, id);
  task.actualMinutes = Math.max(0, (task.actualMinutes || 0) + Number(minutes || 0));
  await task.save();
  return task;
}

module.exports = {
  ...base,
  list,
  create,
  update,
  remove,
  move,
  logTime,
  recomputeProgress,
};
