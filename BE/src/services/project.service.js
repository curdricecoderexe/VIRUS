"use strict";

const mongoose = require("mongoose");
const Project = require("../models/Project");
const Task = require("../models/Task");
const Milestone = require("../models/Milestone");
const ActivityLog = require("../models/ActivityLog");
const ApiError = require("../utils/ApiError");
const { crudService } = require("../utils/crud");
const { TASK_STATUS, PRIORITY } = require("../constants");

const base = crudService(Project, {
  searchFields: ["name", "description"],
  allowedFilters: {
    status: {},
    priority: {},
    featured: {},
    public: {},
    tech: { field: "technologies", array: true },
  },
  defaultSort: "-updatedAt",
  activity: { create: "project.created", update: "project.updated" },
  titleField: "name",
});

async function assertOwner(userId, id) {
  const project = await base.getById(userId, id);
  return project;
}

/** Kanban board: tasks bucketed by status + milestones. */
async function board(userId, id) {
  const project = await assertOwner(userId, id);
  const tasks = await Task.find({ project: id }).sort({ order: 1, createdAt: 1 });
  const columns = TASK_STATUS.map((status) => ({
    status,
    tasks: tasks.filter((t) => t.status === status),
  }));
  const milestones = await Milestone.find({ project: id }).sort({ order: 1 });
  return { project, columns, milestones };
}

/** Per-project analytics. */
async function analytics(userId, id) {
  await assertOwner(userId, id);
  const tasks = await Task.find({ project: id }).lean();

  const byStatus = Object.fromEntries(TASK_STATUS.map((s) => [s, 0]));
  const byPriority = Object.fromEntries(PRIORITY.map((p) => [p, 0]));
  let estimated = 0;
  let actual = 0;
  let cycleSum = 0;
  let cycleCount = 0;

  for (const t of tasks) {
    byStatus[t.status] = (byStatus[t.status] || 0) + 1;
    byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;
    estimated += t.estimatedMinutes || 0;
    actual += t.actualMinutes || 0;
    if (t.completedAt) {
      cycleSum += (new Date(t.completedAt) - new Date(t.createdAt)) / 86400000;
      cycleCount += 1;
    }
  }

  // completions per day over the last 14 days
  const days = [];
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    days.push({
      date: d.toISOString().slice(0, 10),
      completed: tasks.filter(
        (t) => t.completedAt && new Date(t.completedAt) >= d && new Date(t.completedAt) < next
      ).length,
    });
  }

  const [milestoneTotal, milestoneDone] = await Promise.all([
    Milestone.countDocuments({ project: id }),
    Milestone.countDocuments({ project: id, completedAt: { $ne: null } }),
  ]);

  return {
    taskTotal: tasks.length,
    byStatus,
    byPriority,
    time: { estimatedMinutes: estimated, actualMinutes: actual },
    avgCycleDays: cycleCount ? Number((cycleSum / cycleCount).toFixed(1)) : null,
    completionsByDay: days,
    milestones: { total: milestoneTotal, done: milestoneDone },
  };
}

/** Combined activity feed for a project (project + its tasks + milestones). */
async function getActivity(userId, id, query = {}) {
  await assertOwner(userId, id);
  const limit = Math.min(100, parseInt(query.limit, 10) || 40);
  const oid = mongoose.Types.ObjectId.isValid(id)
    ? new mongoose.Types.ObjectId(id)
    : id;
  return ActivityLog.find({
    user: userId,
    $or: [
      { entityType: "Project", entityId: oid },
      { "meta.project": { $in: [String(id), oid] } },
    ],
  })
    .sort({ at: -1 })
    .limit(limit)
    .lean();
}

async function getOneWithCounts(userId, id) {
  const project = await assertOwner(userId, id);
  const [taskCount, doneCount, milestoneCount] = await Promise.all([
    Task.countDocuments({ project: id }),
    Task.countDocuments({ project: id, status: "DONE" }),
    Milestone.countDocuments({ project: id }),
  ]);
  return { project, counts: { tasks: taskCount, done: doneCount, milestones: milestoneCount } };
}

async function remove(userId, id) {
  await assertOwner(userId, id);
  await Promise.all([
    Task.deleteMany({ project: id }),
    Milestone.deleteMany({ project: id }),
  ]);
  return base.remove(userId, id);
}

module.exports = {
  ...base,
  remove,
  board,
  analytics,
  getActivity,
  getOneWithCounts,
};
