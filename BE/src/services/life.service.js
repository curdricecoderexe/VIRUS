"use strict";

/**
 * "Life" planner: the Today page (check-in, water, sleep, top three, journal),
 * the day score, the life wheel, yearly goals, the vision board, the
 * year-in-numbers overview and the data "galaxy".
 *
 * The day score is always computed live from DayLog + habits + focus sessions,
 * so checking a habit elsewhere moves today's score without a DayLog write.
 * `DayLog.score` is only a cache refreshed whenever the log itself changes.
 */

const DayLog = require("../models/DayLog");
const LifeProfile = require("../models/LifeProfile");
const { LIFE_AREAS } = LifeProfile;
const Habit = require("../models/Habit");
const HabitEntry = require("../models/HabitEntry");
const StudySession = require("../models/StudySession");
const Task = require("../models/Task");
const Note = require("../models/Note");
const Transaction = require("../models/Transaction");
const ApiError = require("../utils/ApiError");

const DAY_MS = 86400000;
const MAX_RANGE_DAYS = 400;
const SHOWED_UP = 40; // a day "counts" toward the forgiving streak at this score
const GOOD_DAY = 70;

/* ── dates ─────────────────────────────────────────────── */

const fromYMD = (s) => new Date(`${s}T00:00:00.000Z`);
const toYMD = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => toYMD(new Date(fromYMD(s).getTime() + n * DAY_MS));
const daysBetween = (a, b) => Math.round((fromYMD(b) - fromYMD(a)) / DAY_MS);

function localYMD(date, tz = "UTC") {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Monday of the week containing `ymd`. */
function weekStart(ymd) {
  const dow = fromYMD(ymd).getUTCDay(); // 0 = Sun
  return addDays(ymd, -((dow + 6) % 7));
}

function isDueOn(habit, ymd) {
  if (habit.frequency?.type !== "weekly") return true;
  const days = habit.frequency?.days || [];
  if (!days.length) return true;
  return days.includes(fromYMD(ymd).getUTCDay());
}

/* ── profile ───────────────────────────────────────────── */

async function getProfile(userId) {
  let p = await LifeProfile.findOne({ user: userId });
  if (!p) p = await LifeProfile.create({ user: userId });
  return p;
}

async function updateProfile(userId, data) {
  const p = await getProfile(userId);
  for (const k of ["vision", "visionHighlight", "waterGoal", "sleepGoalMinutes", "focusGoalMinutes"]) {
    if (data[k] !== undefined) p[k] = data[k];
  }
  if (data.goals) {
    p.goals = data.goals.map(({ id, ...g }) => (id ? { _id: id, ...g } : g));
  }
  if (data.board) p.board = data.board;
  await p.save();
  return p;
}

async function addWheel(userId, { date, ratings }, tz) {
  const p = await getProfile(userId);
  const day = date || localYMD(new Date(), tz);
  const clean = Object.fromEntries(LIFE_AREAS.map((a) => [a, ratings[a] ?? null]));
  const existing = p.wheel.find((w) => w.date === day);
  if (existing) existing.ratings = clean;
  else p.wheel.push({ date: day, ratings: clean });
  p.wheel.sort((a, b) => (a.date < b.date ? -1 : 1));
  if (p.wheel.length > 60) p.wheel = p.wheel.slice(-60);
  await p.save();
  return p;
}

/* ── scoring ───────────────────────────────────────────── */

/**
 * Weighted parts of the day score. A part with no meaning for the day (no
 * habits due, focus goal 0) drops out and the rest are rescaled to 100.
 */
const WEIGHTS = { top3: 30, habits: 25, water: 15, sleep: 15, focus: 10, checkin: 5 };

function scoreDay({ log, habitsDue, habitsDone, focusMinutes }, profile) {
  const parts = {};
  const top3 = (log?.top3 || []).filter((t) => t.text);
  parts.top3 = top3.filter((t) => t.done).length / 3;
  if (habitsDue > 0) parts.habits = Math.min(1, habitsDone / habitsDue);
  parts.water = Math.min(1, (log?.water || 0) / (profile.waterGoal || 8));
  parts.sleep = log?.sleepMinutes == null ? 0 : Math.min(1, log.sleepMinutes / (profile.sleepGoalMinutes || 480));
  if (profile.focusGoalMinutes > 0) parts.focus = Math.min(1, focusMinutes / profile.focusGoalMinutes);
  parts.checkin = (log?.mood != null ? 0.5 : 0) + (log?.energy != null ? 0.5 : 0);

  let got = 0;
  let max = 0;
  const breakdown = [];
  for (const [key, w] of Object.entries(WEIGHTS)) {
    if (parts[key] === undefined) continue;
    max += w;
    got += w * parts[key];
    breakdown.push({ key, weight: w, ratio: Math.round(parts[key] * 100) / 100 });
  }
  const score = max ? Math.round((got / max) * 100) : 0;
  // Points still on the table, in the same 0–100 scale as the score.
  for (const b of breakdown) {
    b.points = Math.round(((b.weight * b.ratio) / max) * 100);
    b.max = Math.round((b.weight / max) * 100);
  }
  return { score, breakdown };
}

/** Per-day facts and score for an inclusive date range, computed live. */
async function scoreRange(userId, from, to, tz = "UTC", profile) {
  const span = daysBetween(from, to) + 1;
  if (span < 1) throw ApiError.badRequest("Empty range");
  if (span > MAX_RANGE_DAYS) throw ApiError.badRequest(`Range is limited to ${MAX_RANGE_DAYS} days`);
  profile = profile || (await getProfile(userId));

  // Pad the session window by a day each side so any tz offset is covered.
  const winStart = new Date(fromYMD(from).getTime() - DAY_MS);
  const winEnd = new Date(fromYMD(to).getTime() + 2 * DAY_MS);

  const [logs, habits, entries, sessions] = await Promise.all([
    DayLog.find({ user: userId, date: { $gte: from, $lte: to } }).lean(),
    Habit.find({ user: userId }).select("name color icon frequency active archivedAt createdAt").lean(),
    HabitEntry.find({ user: userId, completed: true, date: { $gte: from, $lte: to } })
      .select("habit date")
      .lean(),
    StudySession.find({ user: userId, startedAt: { $gte: winStart, $lt: winEnd } })
      .select("startedAt focusSeconds")
      .lean(),
  ]);

  const logBy = new Map(logs.map((l) => [l.date, l]));
  const doneBy = new Map();
  for (const e of entries) {
    if (!doneBy.has(e.date)) doneBy.set(e.date, new Set());
    doneBy.get(e.date).add(String(e.habit));
  }
  const focusBy = new Map();
  for (const s of sessions) {
    const d = localYMD(s.startedAt, tz);
    focusBy.set(d, (focusBy.get(d) || 0) + (s.focusSeconds || 0));
  }

  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const log = logBy.get(d) || null;
    // A habit is due on a day it existed and wasn't archived yet.
    const live = habits.filter((h) => {
      const born = localYMD(h.createdAt, tz);
      if (born > d) return false;
      if (h.archivedAt && localYMD(h.archivedAt, tz) <= d) return false;
      return isDueOn(h, d);
    });
    const done = doneBy.get(d) || new Set();
    const habitsDone = live.filter((h) => done.has(String(h._id))).length;
    const focusMinutes = Math.round((focusBy.get(d) || 0) / 60);
    const { score, breakdown } = scoreDay({ log, habitsDue: live.length, habitsDone, focusMinutes }, profile);
    days.push({
      date: d,
      score,
      breakdown,
      logged: !!log,
      mood: log?.mood ?? null,
      energy: log?.energy ?? null,
      water: log?.water ?? 0,
      sleepMinutes: log?.sleepMinutes ?? null,
      top3Done: (log?.top3 || []).filter((t) => t.text && t.done).length,
      habitsDue: live.length,
      habitsDone,
      focusMinutes,
    });
  }
  return days;
}

/* ── today ─────────────────────────────────────────────── */

async function today(userId, { date, tz = "UTC" } = {}) {
  const day = date || localYMD(new Date(), tz);
  const profile = await getProfile(userId);
  const mon = weekStart(day);
  const sun = addDays(mon, 6);

  const [log, week, habits, entries, yearDays] = await Promise.all([
    DayLog.findOne({ user: userId, date: day }),
    scoreRange(userId, mon, sun, tz, profile),
    Habit.find({ user: userId, active: true, archivedAt: null }).sort({ order: 1 }).lean(),
    HabitEntry.find({ user: userId, date: day, completed: true }).select("habit").lean(),
    DayLog.countDocuments({ user: userId, date: { $gte: `${day.slice(0, 4)}-01-01`, $lte: day } }),
  ]);

  const doneSet = new Set(entries.map((e) => String(e.habit)));
  const todayRow = week.find((w) => w.date === day);
  const showedUp = week.filter((w) => w.date <= day && w.score >= SHOWED_UP).length;

  return {
    date: day,
    log: log ? log.toJSON() : { date: day, mood: null, energy: null, water: 0, sleepMinutes: null, top3: [], goodThings: [], onMind: "", breathMinutes: 0 },
    score: todayRow.score,
    breakdown: todayRow.breakdown,
    focusMinutes: todayRow.focusMinutes,
    week: week.map(({ breakdown: _b, ...w }) => w),
    rhythm: {
      // "Miss a day? You don't start over": the week only ever counts up.
      showedUp,
      dayOfWeek: daysBetween(mon, day) + 1,
      threshold: SHOWED_UP,
    },
    daysLoggedThisYear: yearDays,
    habits: habits.map((h) => ({
      id: String(h._id),
      name: h.name,
      color: h.color,
      icon: h.icon,
      dueToday: isDueOn(h, day),
      doneToday: doneSet.has(String(h._id)),
      currentStreak: h.stats?.currentStreak || 0,
    })),
    goals: {
      waterGoal: profile.waterGoal,
      sleepGoalMinutes: profile.sleepGoalMinutes,
      focusGoalMinutes: profile.focusGoalMinutes,
    },
  };
}

async function updateDay(userId, date, data, tz = "UTC") {
  const set = { ...data };
  const inc = {};
  if (set.addBreathMinutes) {
    inc.breathMinutes = set.addBreathMinutes;
    delete set.addBreathMinutes;
  }
  if (set.top3) set.top3 = set.top3.map((t) => ({ text: t.text, done: !!t.done && !!t.text }));
  if (set.goodThings) set.goodThings = set.goodThings.slice(0, 3);

  const update = { $setOnInsert: { user: userId, date } };
  if (Object.keys(set).length) update.$set = set;
  if (Object.keys(inc).length) update.$inc = inc;

  const log = await DayLog.findOneAndUpdate({ user: userId, date }, update, {
    new: true,
    upsert: true,
    runValidators: true,
    setDefaultsOnInsert: true,
  });

  const [row] = await scoreRange(userId, date, date, tz);
  if (log.score !== row.score) {
    log.score = row.score;
    await log.save();
  }
  return { log: log.toJSON(), score: row.score, breakdown: row.breakdown };
}

async function days(userId, { from, to }, tz) {
  return scoreRange(userId, from, to, tz);
}

/* ── year overview ─────────────────────────────────────── */

async function overview(userId, { year, tz = "UTC" } = {}) {
  const nowYMD = localYMD(new Date(), tz);
  const y = year || Number(nowYMD.slice(0, 4));
  const start = `${y}-01-01`;
  const end = `${y}-12-31`;
  const last = nowYMD < end ? nowYMD : end;
  const startDate = new Date(Date.UTC(y, 0, 1) - DAY_MS);
  const endDate = new Date(Date.UTC(y + 1, 0, 1) + DAY_MS);

  const profile = await getProfile(userId);

  const [tasksDone, habitAgg, focusAgg, notes, money, logs] = await Promise.all([
    Task.countDocuments({ user: userId, status: "DONE", completedAt: { $gte: startDate, $lt: endDate } }),
    HabitEntry.aggregate([
      { $match: { user: profile.user, completed: true, date: { $gte: start, $lte: end } } },
      { $group: { _id: "$habit", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    StudySession.aggregate([
      { $match: { user: profile.user, startedAt: { $gte: startDate, $lt: endDate } } },
      { $group: { _id: null, seconds: { $sum: "$focusSeconds" }, sessions: { $sum: 1 } } },
    ]),
    Note.countDocuments({ user: userId, createdAt: { $gte: startDate, $lt: endDate } }),
    Transaction.aggregate([
      { $match: { user: profile.user, date: { $gte: startDate, $lt: endDate } } },
      { $group: { _id: "$kind", total: { $sum: "$amount" } } },
    ]),
    DayLog.find({ user: userId, date: { $gte: start, $lte: end } }).select("date mood").lean(),
  ]);

  const habitIds = habitAgg.slice(0, 5).map((h) => h._id);
  const habitDocs = await Habit.find({ _id: { $in: habitIds }, user: userId }).select("name color icon").lean();
  const habitById = new Map(habitDocs.map((h) => [String(h._id), h]));
  const bloomed = habitAgg
    .slice(0, 5)
    .map((h) => ({ ...habitById.get(String(h._id)), id: String(h._id), count: h.count }))
    .filter((h) => h.name);

  const moods = logs.map((l) => l.mood).filter((m) => m != null);
  const income = money.find((m) => m._id === "income")?.total || 0;
  const expense = money.find((m) => m._id === "expense")?.total || 0;

  // Consistency: the last 40 weeks (280 days) of scores, ending today.
  const consStart = addDays(weekStart(nowYMD), -39 * 7);
  const consistency = await scoreRange(userId, consStart, addDays(weekStart(nowYMD), 6), tz, profile);
  const consistencyRows = consistency.map((d) => ({
    date: d.date,
    score: d.date > nowYMD ? null : d.score,
  }));

  const inYear = consistency.filter((d) => d.date >= start && d.date <= last);
  const daysLeft = nowYMD.slice(0, 4) === String(y) ? daysBetween(nowYMD, end) : y > Number(nowYMD.slice(0, 4)) ? 365 : 0;

  return {
    year: y,
    daysLeft,
    weeksLeft: Math.floor(daysLeft / 7),
    numbers: {
      tasksDone,
      habitCheckins: habitAgg.reduce((s, h) => s + h.count, 0),
      focusHours: Math.round(((focusAgg[0]?.seconds || 0) / 3600) * 10) / 10,
      focusSessions: focusAgg[0]?.sessions || 0,
      notesWritten: notes,
      daysLogged: logs.length,
      avgMood: moods.length ? Math.round((moods.reduce((a, b) => a + b, 0) / moods.length) * 10) / 10 : null,
      goodDays: inYear.filter((d) => d.score >= GOOD_DAY).length,
      saved: Math.round(income - expense),
    },
    bloomed,
    consistency: consistencyRows,
  };
}

/* ── galaxy ────────────────────────────────────────────── */

const GALAXY = [
  { key: "projects", label: "Projects", model: "Project", field: "name", to: "/projects" },
  { key: "tasks", label: "Tasks", model: "Task", field: "title", to: "/tasks" },
  { key: "notes", label: "Notes", model: "Note", field: "title", to: "/notes", filter: { archived: false } },
  { key: "study", label: "Study topics", model: "StudyTopic", field: "name", to: "/study?tab=Topics" },
  { key: "habits", label: "Habits", model: "Habit", field: "name", to: "/consistency", filter: { archivedAt: null } },
  { key: "bookmarks", label: "Bookmarks", model: "Bookmark", field: "title", to: "/bookmarks", filter: { archived: false } },
  { key: "prompts", label: "Prompts", model: "Prompt", field: "title", to: "/prompts", filter: { archived: false } },
  { key: "contacts", label: "People", model: "Contact", field: "name", to: "/calls" },
  { key: "files", label: "Files", model: "File", field: "name", to: "/files", filter: { archived: false } },
  { key: "events", label: "Events", model: "CalendarEvent", field: "title", to: "/calendar" },
];

async function galaxy(userId) {
  const mongoose = require("mongoose");
  const clusters = await Promise.all(
    GALAXY.map(async (g) => {
      const Model = mongoose.model(g.model);
      const filter = { user: userId, ...(g.filter || {}) };
      const [count, items] = await Promise.all([
        Model.countDocuments(filter),
        Model.find(filter).sort({ updatedAt: -1 }).limit(60).select(g.field).lean(),
      ]);
      return {
        key: g.key,
        label: g.label,
        to: g.to,
        count,
        items: items.map((i) => ({ id: String(i._id), title: String(i[g.field] || "Untitled").slice(0, 80) })),
      };
    })
  );
  return { clusters };
}

module.exports = {
  LIFE_AREAS,
  localYMD,
  addDays,
  scoreRange,
  getProfile,
  updateProfile,
  addWheel,
  today,
  updateDay,
  days,
  overview,
  galaxy,
  scoreDay,
};
