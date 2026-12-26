"use strict";

const Category = require("../models/Category");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");

/**
 * Ensure a user has the starter set for a given kind. Idempotent — safe to call
 * from any feature module before it needs categories.
 */
async function ensureDefaults(userId, kind) {
  const defaults = Category.DEFAULTS[kind] || [];
  if (!defaults.length) return;
  const existing = await Category.countDocuments({ user: userId, kind });
  if (existing > 0) return;
  await Category.insertMany(
    defaults.map((d) => ({ ...d, user: userId, kind, system: true })),
    { ordered: false }
  ).catch(() => {}); // ignore races / dup-key
}

async function list(userId, { kind, includeArchived } = {}) {
  const filter = { user: userId };
  if (kind) filter.kind = kind;
  if (!includeArchived) filter.archived = { $ne: true };
  if (kind) await ensureDefaults(userId, kind);
  return Category.find(filter).sort({ kind: 1, name: 1 });
}

async function create(userId, data) {
  const exists = await Category.findOne({
    user: userId,
    kind: data.kind,
    name: data.name,
  });
  if (exists) throw ApiError.conflict("A category with that name already exists");
  const cat = await Category.create({ ...data, user: userId });
  await activity.record({
    user: userId,
    type: "category.created",
    entityType: "Category",
    entityId: cat._id,
    title: cat.name,
  });
  return cat;
}

async function update(userId, id, data) {
  const cat = await Category.findOne({ _id: id, user: userId });
  if (!cat) throw ApiError.notFound("Category not found");
  if (cat.system && data.name && data.name !== cat.name) {
    // renaming a default is fine, but it stops being "system"
    cat.system = false;
  }
  Object.assign(cat, data);
  await cat.save();
  return cat;
}

async function remove(userId, id) {
  const cat = await Category.findOne({ _id: id, user: userId });
  if (!cat) throw ApiError.notFound("Category not found");
  // Soft-delete: feature records may still reference it.
  cat.archived = true;
  await cat.save();
  return true;
}

module.exports = { ensureDefaults, list, create, update, remove };
