"use strict";

const Place = require("../models/Place");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const { crudService } = require("../utils/crud");
const { shareable } = require("../utils/shareable");

const base = crudService(Place, {
  searchFields: ["title", "city", "country", "notes", "cuisine"],
  allowedFilters: { kind: {}, status: {}, favorite: {}, visibility: {}, city: {}, tag: { field: "tags", array: true } },
  defaultSort: "-updatedAt",
  titleField: "title",
});

const share = shareable(Place, {
  copyFields: ["kind", "title", "city", "country", "address", "mapsUrl", "cover", "cuisine", "mustTry", "tags"],
  resetOnCopy: { status: "wishlist" },
});

function stamp(doc, data) {
  if (data.status === "visited" && !doc.visitedAt) doc.visitedAt = doc.endDate || doc.startDate || new Date();
  if (data.status && data.status !== "visited" && data.visitedAt === undefined) doc.visitedAt = null;
}

async function create(userId, data) {
  const doc = new Place({ ...data, user: userId });
  stamp(doc, data);
  await doc.save();
  await activity.record({ user: userId, type: "explore.added", entityType: "Place", entityId: doc._id, title: doc.title });
  return doc;
}

async function update(userId, id, data) {
  const doc = await base.getById(userId, id);
  const was = doc.status;
  Object.assign(doc, data);
  stamp(doc, data);
  await doc.save();
  if (was !== "visited" && doc.status === "visited") {
    await activity.record({ user: userId, type: "explore.visited", entityType: "Place", entityId: doc._id, title: doc.title });
  }
  return doc;
}

async function toggleCheck(userId, id, itemId) {
  const doc = await base.getById(userId, id);
  const item = doc.checklist.id(itemId);
  if (!item) throw ApiError.notFound("Checklist item not found");
  item.done = !item.done;
  await doc.save();
  return doc;
}

async function stats(userId) {
  const items = await Place.find({ user: userId }).select("kind status city country rating budget spent visitedAt startDate").lean();
  const byKind = {};
  const byStatus = { wishlist: 0, planned: 0, visited: 0 };
  const cities = new Set();
  const countries = new Set();
  let budget = 0;
  let spent = 0;
  let rated = 0;
  let ratingSum = 0;
  const now = Date.now();
  const upcoming = [];
  for (const p of items) {
    byKind[p.kind] = byKind[p.kind] || { total: 0, wishlist: 0, planned: 0, visited: 0 };
    byKind[p.kind].total += 1;
    byKind[p.kind][p.status] += 1;
    byStatus[p.status] += 1;
    if (p.status === "visited") {
      if (p.city) cities.add(p.city.toLowerCase());
      if (p.country) countries.add(p.country.toLowerCase());
    }
    if (p.kind === "trip") {
      budget += p.budget || 0;
      spent += p.spent || 0;
      if (p.startDate && new Date(p.startDate).getTime() >= now - 86400000 && p.status !== "visited") upcoming.push(p);
    }
    if (p.rating) {
      rated += 1;
      ratingSum += p.rating;
    }
  }
  upcoming.sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  return {
    total: items.length,
    byKind,
    byStatus,
    citiesVisited: cities.size,
    countriesVisited: countries.size,
    tripBudget: budget,
    tripSpent: spent,
    nextTrip: upcoming[0] ? { id: String(upcoming[0]._id), startDate: upcoming[0].startDate } : null,
    avgRating: rated ? Math.round((ratingSum / rated) * 10) / 10 : null,
  };
}

module.exports = { ...base, create, update, toggleCheck, stats, ...share };
