"use strict";

const mongoose = require("mongoose");
const ApiError = require("./ApiError");
const Connection = require("../models/Connection");

/** Ids of users this user has an accepted connection with. */
async function connectedIds(userId) {
  const rows = await Connection.find({
    status: "accepted",
    $or: [{ requester: userId }, { recipient: userId }],
  })
    .select("requester recipient")
    .lean();
  return rows.map((c) => (String(c.requester) === String(userId) ? c.recipient : c.requester));
}

/**
 * Community helpers for an owner-scoped model with `visibility` and `likes`:
 * a feed of what others share with you, like toggling and "save a copy".
 * `copyFields` lists what a saved copy keeps (never the owner's private notes).
 */
function shareable(Model, { copyFields = [], resetOnCopy = {} } = {}) {
  /** Visible to `userId`: public items, or connections-only items by a connection. */
  async function visibleFilter(userId) {
    const peers = await connectedIds(userId);
    return {
      user: { $ne: new mongoose.Types.ObjectId(String(userId)) },
      $or: [{ visibility: "public" }, { visibility: "connections", user: { $in: peers } }],
    };
  }

  async function feed(userId, query = {}) {
    const filter = await visibleFilter(userId);
    if (query.kind) filter.kind = query.kind;
    if (query.q) filter.title = { $regex: String(query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    if (query.scope === "connections") filter.$or = [{ visibility: { $in: ["connections", "public"] }, user: { $in: await connectedIds(userId) } }];
    const limit = Math.min(60, Math.max(1, parseInt(query.limit, 10) || 30));
    const docs = await Model.find(filter).sort("-updatedAt").limit(limit).populate({ path: "user", select: "name avatarUrl" });
    return docs.map((d) => {
      const json = d.toJSON();
      json.likedByMe = d.likes.some((u) => String(u) === String(userId));
      json.owner = d.user ? { id: d.user.id, name: d.user.name, avatarUrl: d.user.avatarUrl || "" } : null;
      delete json.user;
      return json;
    });
  }

  async function findVisible(userId, id) {
    const filter = await visibleFilter(userId);
    const doc = await Model.findOne({ _id: id, ...filter });
    if (!doc) throw ApiError.notFound("Not found");
    return doc;
  }

  async function toggleLike(userId, id) {
    const doc = await findVisible(userId, id);
    const mine = doc.likes.some((u) => String(u) === String(userId));
    await Model.updateOne({ _id: doc._id }, mine ? { $pull: { likes: userId } } : { $addToSet: { likes: userId } });
    return { liked: !mine, likeCount: doc.likes.length + (mine ? -1 : 1) };
  }

  async function saveCopy(userId, id) {
    const src = await findVisible(userId, id);
    const exists = await Model.findOne({ user: userId, savedFrom: src._id });
    if (exists) return exists;
    const data = { user: userId, savedFrom: src._id, visibility: "private", ...resetOnCopy };
    for (const f of copyFields) data[f] = src[f];
    return Model.create(data);
  }

  return { feed, toggleLike, saveCopy, connectedIds };
}

module.exports = { shareable, connectedIds };
