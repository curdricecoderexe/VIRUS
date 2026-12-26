"use strict";

const logger = require("../utils/logger");
const env = require("../config/env");
const Notification = require("../models/Notification");
const { paginatedList } = require("../utils/query");

/**
 * Pluggable outbound notification layer.
 *
 * `deliver()` persists a Notification row and hands off to the channel's
 * provider. Only the `inapp` channel is wired now (the row itself is the
 * delivery); phase 16 registers email / browser-push / Telegram providers.
 */
const providers = new Map(); // channel -> async ({ notification }) => void

function registerProvider(channel, fn) {
  providers.set(channel, fn);
}

async function deliver({
  user,
  channel = "inapp",
  title,
  body = "",
  relatedType,
  relatedId,
  sendAt,
}) {
  let notification;
  try {
    notification = await Notification.create({
      user,
      channel,
      title,
      body,
      relatedType,
      relatedId,
      sendAt: sendAt || new Date(),
      status: channel === "inapp" ? "sent" : "queued",
      sentAt: channel === "inapp" ? new Date() : undefined,
    });
  } catch (err) {
    logger.warn({ err, channel }, "notification.create failed");
    return { delivered: false };
  }

  if (channel !== "inapp") {
    const provider = providers.get(channel);
    if (provider) {
      try {
        await provider({ notification });
        notification.status = "sent";
        notification.sentAt = new Date();
        await notification.save();
      } catch (err) {
        logger.warn({ err, channel }, "notification provider failed");
        notification.status = "failed";
        await notification.save();
      }
    } else {
      logger.info({ channel, title }, "notification queued (no provider yet)");
    }
  }

  return {
    delivered: notification.status === "sent",
    id: notification.id,
    preview: env.isProd ? undefined : { channel, title, body },
  };
}

async function list(userId, query = {}) {
  const baseFilter = { user: userId, channel: "inapp" };
  if (query.unread === "true") baseFilter.status = { $ne: "read" };
  return paginatedList(Notification, { baseFilter, query, defaultSort: "-sendAt" });
}

async function unreadCount(userId) {
  return Notification.countDocuments({
    user: userId,
    channel: "inapp",
    status: { $ne: "read" },
  });
}

async function markRead(userId, id) {
  const n = await Notification.findOne({ _id: id, user: userId });
  if (!n) return false;
  n.status = "read";
  n.readAt = new Date();
  await n.save();
  return true;
}

async function markAllRead(userId) {
  await Notification.updateMany(
    { user: userId, channel: "inapp", status: { $ne: "read" } },
    { $set: { status: "read", readAt: new Date() } }
  );
}

module.exports = {
  registerProvider,
  deliver,
  list,
  unreadCount,
  markRead,
  markAllRead,
};
