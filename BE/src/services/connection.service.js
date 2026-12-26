"use strict";

const Connection = require("../models/Connection");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const notifications = require("./notification.service");
const { paginatedList } = require("../utils/query");

/**
 * Two-participant resource — doesn't fit crudService's single-owner
 * `{ user: userId }` scoping, so this is hand-rolled. `list`/`create`/`respond`/
 * `remove` all still take `(userId, ...)` first, matching what `crudController`
 * expects, so the controller can still reuse it for the parts that line up.
 */

async function list(userId, query = {}) {
  const filter = { $or: [{ requester: userId }, { recipient: userId }] };
  if (query.status) filter.status = query.status;
  return paginatedList(Connection, {
    baseFilter: filter,
    query,
    defaultSort: "-createdAt",
    populate: [
      { path: "requester", select: "name email avatarUrl chatPublicKey" },
      { path: "recipient", select: "name email avatarUrl chatPublicKey" },
    ],
  });
}

async function getById(userId, id) {
  const doc = await Connection.findOne({
    _id: id,
    $or: [{ requester: userId }, { recipient: userId }],
  }).populate([
    { path: "requester", select: "name email avatarUrl chatPublicKey" },
    { path: "recipient", select: "name email avatarUrl chatPublicKey" },
  ]);
  if (!doc) throw ApiError.notFound("Connection not found");
  return doc;
}

/**
 * Invite another registered user to connect (by email). Deliberately doesn't
 * distinguish "no such user" from "found but rate-limited elsewhere" in a way
 * that's cheap to script — see `connectionLimiter` on the route — full
 * enumeration-proofing is out of scope for this app, noted in the roadmap.
 */
async function create(userId, { email }) {
  const target = await User.findOne({ email }).select("_id");
  if (!target) throw ApiError.notFound("No PersonalOS user with that email");
  if (String(target._id) === String(userId)) {
    throw ApiError.badRequest("You can't connect with yourself");
  }

  const pairKey = Connection.pairKeyFor(userId, target._id);
  let doc = await Connection.findOne({ pairKey });
  if (doc) {
    if (doc.status === "blocked") throw ApiError.forbidden("Unable to connect");
    if (doc.status === "declined") {
      doc.status = "pending";
      doc.requester = userId;
      doc.recipient = target._id;
      await doc.save();
    }
    // pending/accepted: idempotent, just return the existing doc.
  } else {
    doc = await Connection.create({
      requester: userId,
      recipient: target._id,
      pairKey,
      status: "pending",
    });
  }

  await activity.record({
    user: userId,
    type: "connection.requested",
    entityType: "Connection",
    entityId: doc._id,
    title: `Invite to ${email}`,
  });
  await notifications.deliver({
    user: target._id,
    title: "New connection request",
    body: "Someone wants to connect with you on PersonalOS.",
    relatedType: "Connection",
    relatedId: doc._id,
  });

  return doc;
}

/** Accept/decline/block — only the recipient may act on a pending request. */
async function respond(userId, id, status) {
  const doc = await Connection.findOne({
    _id: id,
    $or: [{ requester: userId }, { recipient: userId }],
  });
  if (!doc) throw ApiError.notFound("Connection not found");

  const isRecipient = String(doc.recipient) === String(userId);
  const isRequester = String(doc.requester) === String(userId);

  if (["accepted", "declined"].includes(status) && !isRecipient) {
    throw ApiError.forbidden("Only the recipient can respond to this request");
  }
  if (status === "blocked" && !isRecipient && !isRequester) {
    throw ApiError.forbidden();
  }

  doc.status = status;
  await doc.save();

  if (status === "accepted") {
    await activity.record({
      user: userId,
      type: "connection.accepted",
      entityType: "Connection",
      entityId: doc._id,
      title: "Connection accepted",
    });
    const otherId = isRecipient ? doc.requester : doc.recipient;
    await notifications.deliver({
      user: otherId,
      title: "Connection accepted",
      body: "You can now chat with them.",
      relatedType: "Connection",
      relatedId: doc._id,
    });
  }

  return doc;
}

async function remove(userId, id) {
  const doc = await Connection.findOne({
    _id: id,
    $or: [{ requester: userId }, { recipient: userId }],
  });
  if (!doc) throw ApiError.notFound("Connection not found");
  await doc.deleteOne();
  return true;
}

/** True if `userId` and `peerId` have an accepted connection. */
async function isConnected(userId, peerId) {
  const pairKey = Connection.pairKeyFor(userId, peerId);
  const doc = await Connection.findOne({ pairKey, status: "accepted" }).select("_id");
  return !!doc;
}

module.exports = { list, getById, create, respond, remove, isConnected };
