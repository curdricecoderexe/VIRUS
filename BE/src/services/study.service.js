"use strict";

const StudySession = require("../models/StudySession");
const StudyTask = require("../models/StudyTask");
const StudyTopic = require("../models/StudyTopic");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const { crudService } = require("../utils/crud");

const sessions = crudService(StudySession, {
  searchFields: ["subject", "topic", "notes"],
  allowedFilters: { subject: {} },
  defaultSort: "-startedAt",
  titleField: "subject",
});

const tasks = crudService(StudyTask, {
  searchFields: ["title", "subject"],
  allowedFilters: { done: {} },
  defaultSort: "done -createdAt",
  titleField: "title",
});

// ── Sessions ─────────────────────────────────────────────

async function createSession(userId, data) {
  if (data.topicRef) await ownedTopic(userId, data.topicRef);
  const doc = await StudySession.create({ ...data, user: userId });
  const mins = Math.round(doc.focusSeconds / 60);
  await activity.record({
    user: userId,
    type: "study.session",
    entityType: "StudySession",
    entityId: doc._id,
    title: `Studied ${doc.subject}${doc.topic ? ` · ${doc.topic}` : ""} for ${mins} min`,
    meta: { focusSeconds: doc.focusSeconds, pomodoros: doc.pomodoros },
  });
  return doc;
}

// ── Tasks ────────────────────────────────────────────────

async function createTask(userId, data) {
  if (data.topic) await ownedTopic(userId, data.topic);
  return tasks.create(userId, data);
}

async function updateTask(userId, id, data) {
  if (data.topic) await ownedTopic(userId, data.topic);
  const doc = await tasks.getById(userId, id);
  const becameDone = data.done === true && !doc.done;
  Object.assign(doc, data);
  if (data.done === true && !doc.doneAt) doc.doneAt = new Date();
  if (data.done === false) doc.doneAt = null;
  await doc.save();
  if (becameDone) {
    await activity.record({
      user: userId,
      type: "study.task.done",
      entityType: "StudyTask",
      entityId: doc._id,
      title: doc.title,
    });
  }
  return doc;
}

/** A focus block finished while this task was active. */
async function addPomodoro(userId, id) {
  const doc = await tasks.getById(userId, id);
  doc.pomodorosDone += 1;
  await doc.save();
  return doc;
}

// ── Analytics ────────────────────────────────────────────

function safeTz(tz) {
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: tz || "UTC" });
    return tz || "UTC";
  } catch {
    return "UTC";
  }
}

/** Calendar helpers that work on YYYY-MM-DD keys in the user's timezone. */
function makeCalendar(tz) {
  const dayFmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const hourFmt = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hour12: false });
  const dayKey = (d) => dayFmt.format(d);
  const hourOf = (d) => Number(hourFmt.format(d)) % 24;
  // Pure calendar arithmetic on keys — immune to DST jumps.
  const shift = (key, days) => {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
  };
  const weekday = (key) => {
    const [y, m, d] = key.split("-").map(Number);
    return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // Mon=0
  };
  return { dayKey, hourOf, shift, weekday };
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

async function analytics(userId, { days = 30, tz } = {}) {
  const zone = safeTz(tz);
  const cal = makeCalendar(zone);
  const today = cal.dayKey(new Date());
  const rangeStart = cal.shift(today, -(days - 1));
  const weekStart = cal.shift(today, -6);

  const [allSessions, doneTasks] = await Promise.all([
    StudySession.find({ user: userId })
      .select("subject startedAt focusSeconds breakSeconds pomodoros focusRating")
      .sort({ startedAt: 1 })
      .lean(),
    StudyTask.find({ user: userId, done: true, doneAt: { $ne: null } }).select("doneAt").lean(),
  ]);

  // Daily buckets for the range.
  const daily = new Map();
  for (let i = 0; i < days; i++) {
    const key = cal.shift(rangeStart, i);
    daily.set(key, { date: key, focusMinutes: 0, sessions: 0, tasksDone: 0 });
  }

  const studiedDays = new Set();
  const bySubject = new Map();
  const byHour = Array.from({ length: 24 }, (_, hour) => ({ hour, minutes: 0 }));
  const byWeekday = WEEKDAYS.map((day) => ({ day, minutes: 0 }));
  let allTimeSeconds = 0;
  let todaySeconds = 0;
  let weekSeconds = 0;
  let rangeSeconds = 0;
  let rangeSessions = 0;
  let rangePomodoros = 0;
  let ratingSum = 0;
  let ratingCount = 0;

  for (const s of allSessions) {
    const key = cal.dayKey(s.startedAt);
    allTimeSeconds += s.focusSeconds;
    if (s.focusSeconds >= 60) studiedDays.add(key);
    if (key === today) todaySeconds += s.focusSeconds;
    if (key >= weekStart) weekSeconds += s.focusSeconds;
    if (key < rangeStart) continue;

    rangeSeconds += s.focusSeconds;
    rangeSessions += 1;
    rangePomodoros += s.pomodoros || 0;
    if (s.focusRating) {
      ratingSum += s.focusRating;
      ratingCount += 1;
    }
    const bucket = daily.get(key);
    if (bucket) {
      bucket.focusMinutes += s.focusSeconds / 60;
      bucket.sessions += 1;
    }
    const subj = s.subject || "General";
    const sb = bySubject.get(subj) || { subject: subj, minutes: 0, sessions: 0 };
    sb.minutes += s.focusSeconds / 60;
    sb.sessions += 1;
    bySubject.set(subj, sb);
    byHour[cal.hourOf(s.startedAt)].minutes += s.focusSeconds / 60;
    byWeekday[cal.weekday(key)].minutes += s.focusSeconds / 60;
  }

  let tasksDoneToday = 0;
  let tasksDoneWeek = 0;
  let tasksDoneRange = 0;
  for (const t of doneTasks) {
    const key = cal.dayKey(t.doneAt);
    if (key === today) tasksDoneToday += 1;
    if (key >= weekStart) tasksDoneWeek += 1;
    if (key >= rangeStart) {
      tasksDoneRange += 1;
      const bucket = daily.get(key);
      if (bucket) bucket.tasksDone += 1;
    }
  }

  // Streaks: a day counts with ≥1 min of focus. Today not studied yet doesn't
  // break the current streak — it starts counting from yesterday.
  let currentStreak = 0;
  let cursor = studiedDays.has(today) ? today : cal.shift(today, -1);
  while (studiedDays.has(cursor)) {
    currentStreak += 1;
    cursor = cal.shift(cursor, -1);
  }
  let longestStreak = 0;
  let run = 0;
  let prev = null;
  for (const key of [...studiedDays].sort()) {
    run = prev && cal.shift(prev, 1) === key ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
    prev = key;
  }

  const round = (n) => Math.round(n * 10) / 10;
  return {
    range: { days, tz: zone, from: rangeStart, to: today },
    totals: {
      todaySeconds,
      weekSeconds,
      rangeSeconds,
      allTimeSeconds,
      sessions: rangeSessions,
      pomodoros: rangePomodoros,
      avgSessionSeconds: rangeSessions ? Math.round(rangeSeconds / rangeSessions) : 0,
      avgFocusRating: ratingCount ? round(ratingSum / ratingCount) : null,
      tasksDoneToday,
      tasksDoneWeek,
      tasksDoneRange,
      currentStreak,
      longestStreak,
      daysStudied: [...studiedDays].filter((k) => k >= rangeStart).length,
    },
    daily: [...daily.values()].map((d) => ({ ...d, focusMinutes: round(d.focusMinutes) })),
    bySubject: [...bySubject.values()]
      .map((s) => ({ ...s, minutes: round(s.minutes) }))
      .sort((a, b) => b.minutes - a.minutes),
    byHour: byHour.map((h) => ({ ...h, minutes: round(h.minutes) })),
    byWeekday: byWeekday.map((w) => ({ ...w, minutes: round(w.minutes) })),
  };
}

// ── Topic tree ───────────────────────────────────────────

const MAX_DEPTH = 6;
const MAX_IMPORT = 300;

async function ownedTopic(userId, id) {
  if (!id) return null;
  const t = await StudyTopic.findOne({ _id: id, user: userId });
  if (!t) throw ApiError.notFound("Topic not found");
  return t;
}

async function depthOf(userId, id) {
  let depth = 0;
  let cur = id ? await StudyTopic.findOne({ _id: id, user: userId }).select("parent").lean() : null;
  while (cur) {
    depth += 1;
    if (depth > MAX_DEPTH + 1) break;
    cur = cur.parent ? await StudyTopic.findOne({ _id: cur.parent, user: userId }).select("parent").lean() : null;
  }
  return depth; // number of ancestors incl. the node itself
}

async function descendantIds(userId, id) {
  const all = await StudyTopic.find({ user: userId }).select("parent").lean();
  const kids = new Map();
  for (const t of all) {
    const p = t.parent ? String(t.parent) : null;
    if (!kids.has(p)) kids.set(p, []);
    kids.get(p).push(String(t._id));
  }
  const out = [];
  const stack = [String(id)];
  while (stack.length) {
    const cur = stack.pop();
    for (const k of kids.get(cur) || []) {
      out.push(k);
      stack.push(k);
    }
  }
  return out;
}

async function createTopic(userId, data) {
  if (data.parent) {
    await ownedTopic(userId, data.parent);
    if ((await depthOf(userId, data.parent)) >= MAX_DEPTH) {
      throw ApiError.badRequest(`Topics can be nested at most ${MAX_DEPTH} levels deep`);
    }
  }
  const order = await StudyTopic.countDocuments({ user: userId, parent: data.parent || null });
  return StudyTopic.create({ ...data, parent: data.parent || null, order, user: userId });
}

async function updateTopic(userId, id, data) {
  const doc = await ownedTopic(userId, id);
  if ("parent" in data && String(data.parent || "") !== String(doc.parent || "")) {
    if (data.parent) {
      if (String(data.parent) === String(id)) throw ApiError.badRequest("A topic can't be its own parent");
      await ownedTopic(userId, data.parent);
      const desc = await descendantIds(userId, id);
      if (desc.includes(String(data.parent))) {
        throw ApiError.badRequest("Can't move a topic inside its own subtopic");
      }
    }
    data.order = await StudyTopic.countDocuments({ user: userId, parent: data.parent || null });
  }
  Object.assign(doc, data);
  await doc.save();
  return doc;
}

/** Deletes the node and its whole subtree; tasks/sessions keep existing, just unlinked. */
async function removeTopic(userId, id) {
  await ownedTopic(userId, id);
  const ids = [String(id), ...(await descendantIds(userId, id))];
  await Promise.all([
    StudyTopic.deleteMany({ user: userId, _id: { $in: ids } }),
    StudyTask.updateMany({ user: userId, topic: { $in: ids } }, { $set: { topic: null } }),
    StudySession.updateMany({ user: userId, topicRef: { $in: ids } }, { $set: { topicRef: null } }),
  ]);
  return ids.length;
}

async function importTopics(userId, { parent = null, nodes }) {
  if (parent) await ownedTopic(userId, parent);
  let budget = MAX_IMPORT;
  const baseDepth = parent ? await depthOf(userId, parent) : 0;
  const created = [];
  async function walk(list, parentId, depth) {
    if (depth > MAX_DEPTH) return;
    // Merge by name (case-insensitive) with existing siblings so re-applying
    // a template fills gaps instead of duplicating nodes.
    const siblings = await StudyTopic.find({ user: userId, parent: parentId }).select("name targetMinutes");
    const byName = new Map(siblings.map((x) => [x.name.trim().toLowerCase(), x]));
    let order = siblings.length;
    for (const n of list) {
      if (budget-- <= 0) return;
      let doc = byName.get(n.name.trim().toLowerCase());
      if (doc) {
        if (!doc.targetMinutes && n.targetMinutes) {
          doc.targetMinutes = n.targetMinutes;
          await doc.save();
        }
      } else {
        doc = await StudyTopic.create({
          user: userId,
          name: n.name,
          parent: parentId,
          targetMinutes: n.targetMinutes || 0,
          order: order++,
        });
        byName.set(n.name.trim().toLowerCase(), doc);
        created.push(doc._id);
      }
      if (n.children?.length) await walk(n.children, doc._id, depth + 1);
    }
  }
  await walk(nodes, parent, baseDepth + 1);
  return created.length;
}

/**
 * Whole tree with roll-ups. Each node: own* = linked directly, total* = incl.
 * all descendants. Sessions without a topicRef count toward the root whose
 * name matches their subject, so pre-tree history still shows up.
 */
async function topicTree(userId) {
  const [topics, tasks, sessions] = await Promise.all([
    StudyTopic.find({ user: userId }).sort({ order: 1, createdAt: 1 }).lean(),
    StudyTask.find({ user: userId, topic: { $ne: null } })
      .select("title done topic pomodorosDone estimatePomodoros")
      .sort({ done: 1, createdAt: -1 })
      .lean(),
    StudySession.find({ user: userId }).select("topicRef subject focusSeconds startedAt").lean(),
  ]);

  const nodes = new Map();
  for (const t of topics) {
    nodes.set(String(t._id), {
      id: String(t._id),
      name: t.name,
      parent: t.parent ? String(t.parent) : null,
      targetMinutes: t.targetMinutes || 0,
      done: t.done,
      notes: t.notes || "",
      ownMinutes: 0,
      ownSessions: 0,
      lastStudiedAt: null,
      tasks: [],
      children: [],
    });
  }
  const rootsByName = new Map();
  for (const n of nodes.values()) {
    if (!n.parent || !nodes.has(n.parent)) rootsByName.set(n.name.toLowerCase(), n);
  }

  for (const s of sessions) {
    const node =
      (s.topicRef && nodes.get(String(s.topicRef))) ||
      (!s.topicRef && rootsByName.get(String(s.subject || "").toLowerCase()));
    if (!node) continue;
    node.ownMinutes += s.focusSeconds / 60;
    node.ownSessions += 1;
    if (!node.lastStudiedAt || s.startedAt > node.lastStudiedAt) node.lastStudiedAt = s.startedAt;
  }
  for (const t of tasks) {
    const node = nodes.get(String(t.topic));
    if (node) {
      node.tasks.push({
        id: String(t._id),
        title: t.title,
        done: t.done,
        pomodorosDone: t.pomodorosDone,
        estimatePomodoros: t.estimatePomodoros,
      });
    }
  }

  const roots = [];
  for (const n of nodes.values()) {
    if (n.parent && nodes.has(n.parent)) nodes.get(n.parent).children.push(n);
    else roots.push(n);
  }

  const round = (x) => Math.round(x * 10) / 10;
  function roll(n) {
    let minutes = n.ownMinutes;
    let target = n.targetMinutes;
    let tasksTotal = n.tasks.length;
    let tasksDone = n.tasks.filter((t) => t.done).length;
    let topicsTotal = 0;
    let topicsDone = 0;
    let last = n.lastStudiedAt;
    for (const c of n.children) {
      roll(c);
      minutes += c.totalMinutes;
      target += c.totalTargetMinutes;
      tasksTotal += c.tasksTotal;
      tasksDone += c.tasksDone;
      topicsTotal += 1 + c.topicsTotal;
      topicsDone += (c.done ? 1 : 0) + c.topicsDone;
      if (c.lastStudiedAt && (!last || c.lastStudiedAt > last)) last = c.lastStudiedAt;
    }
    n.ownMinutes = round(n.ownMinutes);
    n.totalMinutes = round(minutes);
    n.totalTargetMinutes = target;
    n.tasksTotal = tasksTotal;
    n.tasksDone = tasksDone;
    n.topicsTotal = topicsTotal;
    n.topicsDone = topicsDone;
    n.lastStudiedAt = last;
  }
  roots.forEach(roll);
  return roots;
}

/** Distinct subjects the user has used, most recent first — for the picker. */
async function subjects(userId) {
  const [a, b] = await Promise.all([
    StudySession.distinct("subject", { user: userId }),
    StudyTask.distinct("subject", { user: userId }),
  ]);
  return [...new Set([...a, ...b].filter(Boolean))].sort((x, y) => x.localeCompare(y));
}

module.exports = {
  sessions: { ...sessions, create: createSession },
  tasks: { ...tasks, create: createTask, update: updateTask, addPomodoro },
  topics: {
    tree: topicTree,
    create: createTopic,
    update: updateTopic,
    remove: removeTopic,
    import: importTopics,
  },
  analytics,
  subjects,
};
