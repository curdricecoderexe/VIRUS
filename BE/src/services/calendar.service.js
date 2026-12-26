"use strict";

const CalendarEvent = require("../models/CalendarEvent");
const Project = require("../models/Project");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const { expandOccurrences } = require("../utils/recurrence");

const SERIES_FIELDS = [
  "title",
  "description",
  "location",
  "color",
  "allDay",
  "category",
  "project",
  "reminders",
];

async function assertRefs(userId, data) {
  if (data.project) {
    const owns = await Project.exists({ _id: data.project, user: userId });
    if (!owns) throw ApiError.badRequest("Unknown project");
  }
}

function normaliseDates(data) {
  if (data.start) data.start = new Date(data.start);
  if (data.end) data.end = new Date(data.end);
  if (data.start && data.end && data.end < data.start) {
    throw ApiError.badRequest("Event end is before its start");
  }
  if (data.recurrence?.until) data.recurrence.until = new Date(data.recurrence.until);
}

async function create(userId, data) {
  normaliseDates(data);
  await assertRefs(userId, data);
  const ev = await CalendarEvent.create({ ...data, user: userId });
  await activity.record({
    user: userId,
    type: "calendarEvent.created",
    entityType: "CalendarEvent",
    entityId: ev._id,
    title: ev.title,
  });
  return ev;
}

async function getById(userId, id) {
  const ev = await CalendarEvent.findOne({ _id: id, user: userId });
  if (!ev) throw ApiError.notFound("Event not found");
  return ev;
}

/** Concrete occurrences overlapping [from, to], recurrences expanded. */
async function listEvents(userId, { from, to }) {
  const rangeStart = new Date(from);
  const rangeEnd = new Date(to);

  const [masters, overrides] = await Promise.all([
    CalendarEvent.find({
      user: userId,
      recurrenceParent: null,
      start: { $lte: rangeEnd },
      $or: [
        { "recurrence.freq": "none", end: { $gte: rangeStart } },
        { "recurrence.freq": { $ne: "none" } },
      ],
    }).lean(),
    CalendarEvent.find({
      user: userId,
      recurrenceParent: { $ne: null },
      start: { $lte: rangeEnd },
      end: { $gte: rangeStart },
    }).lean(),
  ]);

  const overrideByKey = new Map();
  for (const o of overrides) {
    if (o.originalStart) {
      overrideByKey.set(`${o.recurrenceParent}|${new Date(o.originalStart).getTime()}`, o);
    }
  }

  const out = [];

  for (const m of masters) {
    if (m.recurrence?.freq === "none") {
      out.push(toOccurrence(m, m.start, m.end));
      continue;
    }
    for (const occ of expandOccurrences(m, rangeStart, rangeEnd)) {
      const key = `${m._id}|${occ.start.getTime()}`;
      if (overrideByKey.has(key)) continue; // rendered from the override instead
      out.push(toOccurrence(m, occ.start, occ.end, occ.start));
    }
  }
  for (const o of overrides) {
    out.push(toOccurrence(o, o.start, o.end, o.originalStart, true));
  }

  out.sort((a, b) => new Date(a.start) - new Date(b.start));
  return out;
}

function toOccurrence(ev, start, end, occurrenceStart = null, isOverride = false) {
  return {
    id: String(ev._id),
    seriesId: String(ev.recurrenceParent || ev._id),
    title: ev.title,
    description: ev.description || "",
    location: ev.location || "",
    color: ev.color,
    allDay: ev.allDay,
    start,
    end,
    occurrenceStart: occurrenceStart ? new Date(occurrenceStart) : null,
    recurring: (ev.recurrence?.freq || "none") !== "none" || !!ev.recurrenceParent,
    recurrence: ev.recurrence || { freq: "none" },
    isOverride,
    category: ev.category ? String(ev.category) : null,
    project: ev.project ? String(ev.project) : null,
    reminders: ev.reminders || [],
  };
}

async function agenda(userId, { days = 14, limit = 50 } = {}) {
  const now = new Date();
  const to = new Date(now.getTime() + days * 86400000);
  const events = await listEvents(userId, { from: now, to });
  return events.filter((e) => new Date(e.end) >= now).slice(0, limit);
}

/**
 * @param {"all"|"this"|"future"} scope  meaning for a recurring series.
 * `occurrenceStart` identifies the target occurrence for this / future.
 */
async function update(userId, id, data, scope = "all", occurrenceStart) {
  const ev = await getById(userId, id);
  normaliseDates(data);
  await assertRefs(userId, data);

  const isSeries = (ev.recurrence?.freq || "none") !== "none";

  if (!isSeries || scope === "all" || ev.recurrenceParent) {
    Object.assign(ev, data);
    await ev.save();
    await recordUpdate(userId, ev);
    return ev;
  }

  const occ = new Date(occurrenceStart || ev.start);

  if (scope === "this") {
    const override = await CalendarEvent.create({
      ...pick(ev.toObject(), SERIES_FIELDS),
      ...data,
      user: userId,
      start: data.start || occ,
      end: data.end || new Date(occ.getTime() + (new Date(ev.end) - new Date(ev.start))),
      recurrence: { freq: "none" },
      recurrenceParent: ev._id,
      originalStart: occ,
    });
    await recordUpdate(userId, override);
    return override;
  }

  // scope === "future": end the current series before this occurrence, start a new one
  const carriedRecurrence = {
    freq: ev.recurrence.freq,
    interval: ev.recurrence.interval,
    count: null,
    byWeekday: [...(ev.recurrence.byWeekday || [])],
    until: data.recurrence?.until ? new Date(data.recurrence.until) : null,
  };
  ev.recurrence.until = new Date(occ.getTime() - 1000);
  await ev.save();
  const next = await CalendarEvent.create({
    ...pick(ev.toObject(), SERIES_FIELDS),
    ...data,
    user: userId,
    start: data.start || occ,
    end: data.end || new Date(occ.getTime() + (new Date(ev.end) - new Date(ev.start))),
    recurrence: carriedRecurrence,
  });
  await recordUpdate(userId, next);
  return next;
}

async function remove(userId, id, scope = "all", occurrenceStart) {
  const ev = await getById(userId, id);
  const isSeries = (ev.recurrence?.freq || "none") !== "none";

  if (!isSeries || ev.recurrenceParent || scope === "all") {
    if (isSeries && scope === "all") {
      await CalendarEvent.deleteMany({ user: userId, recurrenceParent: ev._id });
    }
    await ev.deleteOne();
    return true;
  }

  const occ = new Date(occurrenceStart || ev.start);
  if (scope === "this") {
    await CalendarEvent.updateOne({ _id: ev._id }, { $addToSet: { exdates: occ } });
    await CalendarEvent.deleteOne({ user: userId, recurrenceParent: ev._id, originalStart: occ });
    return true;
  }
  // future
  ev.recurrence.until = new Date(occ.getTime() - 1000);
  await ev.save();
  await CalendarEvent.deleteMany({
    user: userId,
    recurrenceParent: ev._id,
    originalStart: { $gte: occ },
  });
  return true;
}

function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

async function recordUpdate(userId, ev) {
  await activity.record({
    user: userId,
    type: "calendarEvent.updated",
    entityType: "CalendarEvent",
    entityId: ev._id,
    title: ev.title,
  });
}

module.exports = { create, getById, listEvents, agenda, update, remove };
