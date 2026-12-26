"use strict";

const Reminder = require("../models/Reminder");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const notificationService = require("./notification.service");
const { crudService } = require("../utils/crud");
const { paginatedList } = require("../utils/query");

const base = crudService(Reminder, {
  searchFields: ["title", "notes"],
  allowedFilters: { state: {}, type: {} },
  defaultSort: "dueAt",
  activity: { create: "reminder.created" },
  titleField: "title",
});

function advance(date, freq, interval) {
  const d = new Date(date);
  const n = interval || 1;
  if (freq === "daily") d.setDate(d.getDate() + n);
  else if (freq === "weekly") d.setDate(d.getDate() + n * 7);
  else if (freq === "monthly") d.setMonth(d.getMonth() + n);
  else if (freq === "yearly") d.setFullYear(d.getFullYear() + n);
  return d;
}

/** The moment a reminder should actually surface (snooze overrides dueAt). */
function effectiveDue(r) {
  return r.state === "SNOOZED" && r.snoozedUntil ? r.snoozedUntil : r.dueAt;
}

async function list(userId, query = {}) {
  await syncDue(userId);

  const extra = {};
  if (query.due) {
    const now = new Date();
    const startToday = new Date(new Date().setHours(0, 0, 0, 0));
    const endToday = new Date(new Date().setHours(23, 59, 59, 999));
    const weekEnd = new Date(startToday.getTime() + 7 * 86400000);
    if (query.due === "overdue") {
      extra.dueAt = { $lt: startToday };
      extra.state = extra.state || { $in: ["PENDING", "SNOOZED"] };
    } else if (query.due === "today") {
      extra.dueAt = { $gte: startToday, $lte: endToday };
    } else if (query.due === "week") {
      extra.dueAt = { $gte: startToday, $lte: weekEnd };
    } else if (query.due === "upcoming") {
      extra.dueAt = { $gte: now };
      extra.state = extra.state || "PENDING";
    }
  }
  return paginatedList(Reminder, {
    baseFilter: { user: userId, ...extra },
    query,
    searchFields: ["title", "notes"],
    allowedFilters: { state: {}, type: {} },
    defaultSort: "dueAt",
  });
}

/**
 * Lazy materialisation of due notifications — no cron. On every list() we deliver
 * an in-app notification for each reminder whose time has passed and that hasn't
 * been notified since its current due time.
 */
async function syncDue(userId) {
  const now = new Date();
  const candidates = await Reminder.find({
    user: userId,
    state: { $in: ["PENDING", "SNOOZED"] },
    $or: [
      { dueAt: { $lte: now } },
      { snoozedUntil: { $ne: null, $lte: now } },
    ],
  });

  for (const r of candidates) {
    const due = effectiveDue(r);
    if (due > now) continue;
    if (r.lastNotifiedAt && r.lastNotifiedAt >= due) continue;
    for (const channel of r.channels.length ? r.channels : ["inapp"]) {
      await notificationService.deliver({
        user: userId,
        channel,
        title: r.title,
        body: r.notes || "Reminder is due",
        relatedType: "Reminder",
        relatedId: r._id,
      });
    }
    r.lastNotifiedAt = now;
    if (r.state === "SNOOZED") r.state = "PENDING";
    await r.save();
  }
}

async function complete(userId, id) {
  const r = await base.getById(userId, id);
  const recurs = r.recurrence?.freq && r.recurrence.freq !== "none";

  if (recurs) {
    r.dueAt = advance(effectiveDue(r), r.recurrence.freq, r.recurrence.interval);
    r.state = "PENDING";
    r.snoozedUntil = null;
    r.lastNotifiedAt = null;
  } else {
    r.state = "COMPLETED";
    r.completedAt = new Date();
  }
  await r.save();
  await activity.record({
    user: userId,
    type: "reminder.completed",
    entityType: "Reminder",
    entityId: r._id,
    title: r.title,
  });
  return r;
}

async function snooze(userId, id, { minutes, until }) {
  const r = await base.getById(userId, id);
  const target = until
    ? new Date(until)
    : new Date(Date.now() + (minutes || 60) * 60000);
  if (Number.isNaN(target.getTime())) throw ApiError.badRequest("Invalid snooze time");
  r.state = "SNOOZED";
  r.snoozedUntil = target;
  r.lastNotifiedAt = null;
  await r.save();
  return r;
}

async function cancel(userId, id) {
  const r = await base.getById(userId, id);
  r.state = "CANCELLED";
  await r.save();
  return r;
}

async function upcomingSummary(userId) {
  const now = new Date();
  const [overdue, today, upcoming] = await Promise.all([
    Reminder.countDocuments({
      user: userId,
      state: { $in: ["PENDING", "SNOOZED"] },
      dueAt: { $lt: new Date(new Date().setHours(0, 0, 0, 0)) },
    }),
    Reminder.countDocuments({
      user: userId,
      state: { $in: ["PENDING", "SNOOZED"] },
      dueAt: {
        $gte: new Date(new Date().setHours(0, 0, 0, 0)),
        $lte: new Date(new Date().setHours(23, 59, 59, 999)),
      },
    }),
    Reminder.find({ user: userId, state: "PENDING", dueAt: { $gte: now } })
      .select("title dueAt type")
      .sort({ dueAt: 1 })
      .limit(5)
      .lean(),
  ]);
  return { overdue, today, upcoming };
}

module.exports = { ...base, list, syncDue, complete, snooze, cancel, upcomingSummary };
