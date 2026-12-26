"use strict";

const LibraryItem = require("../models/LibraryItem");
const activity = require("./activity.service");
const { crudService } = require("../utils/crud");
const { shareable } = require("../utils/shareable");

const base = crudService(LibraryItem, {
  searchFields: ["title", "creator", "review"],
  allowedFilters: { kind: {}, status: {}, favorite: {}, visibility: {}, tag: { field: "tags", array: true } },
  defaultSort: "-updatedAt",
  titleField: "title",
});

const share = shareable(LibraryItem, {
  copyFields: ["kind", "title", "creator", "year", "cover", "total", "unit", "tags"],
  resetOnCopy: { status: "planned" },
});

/** Keeps dates in step with status so "finished this year" stays honest. */
function stamp(doc, data) {
  if (data.status === "in_progress" && !doc.startedAt) doc.startedAt = new Date();
  if (data.status === "done") {
    if (!doc.finishedAt) doc.finishedAt = new Date();
    if (doc.total && doc.progress < doc.total) doc.progress = doc.total;
  }
  if (data.status && data.status !== "done" && data.finishedAt === undefined) doc.finishedAt = null;
  if (doc.total && doc.progress >= doc.total && doc.status === "in_progress") {
    doc.status = "done";
    doc.finishedAt = doc.finishedAt || new Date();
  }
}

async function create(userId, data) {
  const doc = new LibraryItem({ ...data, user: userId });
  stamp(doc, data);
  await doc.save();
  await activity.record({ user: userId, type: "library.added", entityType: "LibraryItem", entityId: doc._id, title: doc.title });
  return doc;
}

async function update(userId, id, data) {
  const doc = await base.getById(userId, id);
  const wasDone = doc.status === "done";
  Object.assign(doc, data);
  stamp(doc, data);
  await doc.save();
  if (!wasDone && doc.status === "done") {
    await activity.record({ user: userId, type: "library.finished", entityType: "LibraryItem", entityId: doc._id, title: doc.title });
  }
  return doc;
}

async function stats(userId) {
  const items = await LibraryItem.find({ user: userId }).select("kind status rating finishedAt progress total createdAt").lean();
  const year = new Date().getFullYear();
  const byKind = {};
  const byStatus = { planned: 0, in_progress: 0, done: 0, dropped: 0 };
  const perMonth = Array.from({ length: 12 }, (_, m) => ({ month: m, done: 0 }));
  let rated = 0;
  let ratingSum = 0;
  let doneThisYear = 0;
  for (const it of items) {
    byKind[it.kind] = byKind[it.kind] || { total: 0, done: 0, in_progress: 0, planned: 0, dropped: 0 };
    byKind[it.kind].total += 1;
    byKind[it.kind][it.status] += 1;
    byStatus[it.status] += 1;
    if (it.rating) {
      rated += 1;
      ratingSum += it.rating;
    }
    if (it.status === "done" && it.finishedAt && new Date(it.finishedAt).getFullYear() === year) {
      doneThisYear += 1;
      perMonth[new Date(it.finishedAt).getMonth()].done += 1;
    }
  }
  return {
    total: items.length,
    byKind,
    byStatus,
    doneThisYear,
    perMonth,
    avgRating: rated ? Math.round((ratingSum / rated) * 10) / 10 : null,
  };
}

module.exports = { ...base, create, update, stats, ...share };
