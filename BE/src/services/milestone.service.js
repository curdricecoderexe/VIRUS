"use strict";

const Milestone = require("../models/Milestone");
const Project = require("../models/Project");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");

async function assertProject(userId, projectId) {
  const owns = await Project.exists({ _id: projectId, user: userId });
  if (!owns) throw ApiError.notFound("Project not found");
}

async function list(userId, projectId) {
  await assertProject(userId, projectId);
  return Milestone.find({ project: projectId, user: userId }).sort({ order: 1 });
}

async function create(userId, projectId, data) {
  await assertProject(userId, projectId);
  const last = await Milestone.findOne({ project: projectId }).sort({ order: -1 }).select("order");
  const m = await Milestone.create({
    ...data,
    user: userId,
    project: projectId,
    order: (last?.order ?? -1) + 1,
  });
  await activity.record({
    user: userId,
    type: "milestone.created",
    entityType: "Milestone",
    entityId: m._id,
    title: m.title,
    meta: { project: projectId },
  });
  return m;
}

async function update(userId, id, data) {
  const m = await Milestone.findOne({ _id: id, user: userId });
  if (!m) throw ApiError.notFound("Milestone not found");
  const wasComplete = !!m.completedAt;
  Object.assign(m, data);
  if (data.completed !== undefined) {
    m.completedAt = data.completed ? m.completedAt || new Date() : undefined;
  }
  await m.save();
  if (!wasComplete && m.completedAt) {
    await activity.record({
      user: userId,
      type: "milestone.completed",
      entityType: "Milestone",
      entityId: m._id,
      title: m.title,
      meta: { project: m.project },
    });
  }
  return m;
}

async function remove(userId, id) {
  const res = await Milestone.deleteOne({ _id: id, user: userId });
  if (!res.deletedCount) throw ApiError.notFound("Milestone not found");
  return true;
}

module.exports = { list, create, update, remove };
