"use strict";

const LinkedinProfile = require("../models/LinkedinProfile");
const LinkedinItem = require("../models/LinkedinItem");
const ApiError = require("../utils/ApiError");

async function getProfile(userId) {
  let p = await LinkedinProfile.findOne({ user: userId });
  if (!p) p = await LinkedinProfile.create({ user: userId });
  return p;
}

async function updateProfile(userId, data) {
  const p = await getProfile(userId);
  const changed =
    (data.followers != null && data.followers !== p.followers) ||
    (data.connections != null && data.connections !== p.connections) ||
    (data.ssi != null && data.ssi !== p.ssi);
  Object.assign(p, data);
  if (changed) {
    p.snapshots.push({
      date: new Date(),
      followers: p.followers,
      connections: p.connections,
      ssi: p.ssi,
    });
    if (p.snapshots.length > 200) p.snapshots = p.snapshots.slice(-200);
  }
  await p.save();
  return p;
}

const listItems = (userId, kind) =>
  LinkedinItem.find({ user: userId, kind }).sort({ createdAt: -1 });

async function createItem(userId, kind, data) {
  return LinkedinItem.create({
    ...data,
    kind,
    user: userId,
    status: data.status || (kind === "idea" ? "idea" : "draft"),
  });
}

async function updateItem(userId, id, data) {
  const item = await LinkedinItem.findOne({ _id: id, user: userId });
  if (!item) throw ApiError.notFound("Item not found");
  Object.assign(item, data);
  if (data.status === "published" && !item.publishedAt) item.publishedAt = new Date();
  await item.save();
  return item;
}

async function removeItem(userId, id) {
  const res = await LinkedinItem.deleteOne({ _id: id, user: userId });
  if (!res.deletedCount) throw ApiError.notFound("Item not found");
  return true;
}

module.exports = {
  getProfile,
  updateProfile,
  listItems,
  createItem,
  updateItem,
  removeItem,
};
