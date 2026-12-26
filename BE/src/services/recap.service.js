"use strict";

// Activity recap: today / this week / this month / this year, each compared
// with the same stretch of the previous period. Used privately by the
// dashboard and (only the metrics the owner opts into) by the public portfolio.

const mongoose = require("mongoose");
const StudySession = require("../models/StudySession");
const Task = require("../models/Task");
const HabitEntry = require("../models/HabitEntry");
const Note = require("../models/Note");
const Transaction = require("../models/Transaction");
const LibraryItem = require("../models/LibraryItem");
const Place = require("../models/Place");
const life = require("./life.service");

const PERIODS = ["day", "week", "month", "year"];

/** Every metric the recap knows. `private` ones never reach the public site. */
const METRICS = [
  { key: "showedUp", label: "Days showed up", unit: "days" },
  { key: "avgScore", label: "Avg day score", unit: "/100" },
  { key: "studyMinutes", label: "Focused study", unit: "min" },
  { key: "focusSessions", label: "Focus sessions", unit: "" },
  { key: "tasksDone", label: "Tasks completed", unit: "" },
  { key: "habitCheckins", label: "Habit check-ins", unit: "" },
  { key: "notesWritten", label: "Notes written", unit: "" },
  { key: "booksFinished", label: "Books & novels read", unit: "" },
  { key: "watched", label: "Movies, series & anime", unit: "" },
  { key: "placesVisited", label: "Places & food spots", unit: "" },
  { key: "tripsTaken", label: "Trips taken", unit: "" },
  { key: "saved", label: "Money saved", unit: "₹", private: true },
];
const PUBLIC_METRICS = METRICS.filter((m) => !m.private).map((m) => m.key);

const READ = ["book", "novel", "manga"];
const WATCH = ["movie", "series", "anime"];

/** UTC instant of local midnight for `ymd` in `tz`. */
function zonedMidnight(ymd, tz) {
  const guess = Date.parse(`${ymd}T00:00:00Z`);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(guess));
  const get = (t) => Number(parts.find((p) => p.type === t)?.value);
  const asUTC = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
  return new Date(guess - (asUTC - guess));
}

const ymdUTC = (y, m, d) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

/** Start YMD of the current period containing `today`, and of the previous one. */
function bounds(period, today) {
  const [y, m, d] = today.split("-").map(Number);
  if (period === "day") return { start: today, prevStart: life.addDays(today, -1) };
  if (period === "week") {
    const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // Mon = 0
    const start = life.addDays(today, -dow);
    return { start, prevStart: life.addDays(start, -7) };
  }
  if (period === "month") return { start: ymdUTC(y, m - 1, 1), prevStart: ymdUTC(y, m - 2, 1) };
  return { start: ymdUTC(y, 0, 1), prevStart: ymdUTC(y - 1, 0, 1) };
}

async function countsBetween(rawUserId, from, to) {
  // Aggregations don't cast like find() does — always use a real ObjectId.
  const userId = new mongoose.Types.ObjectId(String(rawUserId));
  const range = { $gte: from, $lt: to };
  const [study, tasksDone, notesWritten, lib, places, tx] = await Promise.all([
    StudySession.aggregate([
      { $match: { user: userId, startedAt: range } },
      { $group: { _id: null, secs: { $sum: "$focusSeconds" }, n: { $sum: 1 } } },
    ]),
    Task.countDocuments({ user: userId, completedAt: range }),
    Note.countDocuments({ user: userId, createdAt: range }),
    LibraryItem.find({ user: userId, finishedAt: range }).select("kind").lean(),
    Place.find({ user: userId, visitedAt: range }).select("kind").lean(),
    Transaction.aggregate([
      { $match: { user: userId, date: range } },
      { $group: { _id: "$kind", total: { $sum: "$amount" } } },
    ]),
  ]);
  const inc = tx.find((t) => t._id === "income")?.total || 0;
  const exp = tx.find((t) => t._id === "expense")?.total || 0;
  return {
    studyMinutes: Math.round((study[0]?.secs || 0) / 60),
    focusSessions: study[0]?.n || 0,
    tasksDone,
    notesWritten,
    booksFinished: lib.filter((x) => READ.includes(x.kind)).length,
    watched: lib.filter((x) => WATCH.includes(x.kind)).length,
    placesVisited: places.filter((p) => p.kind !== "trip").length,
    tripsTaken: places.filter((p) => p.kind === "trip").length,
    saved: Math.round(inc - exp),
  };
}

async function periodRecap(userId, period, today, tz, profile, now) {
  const { start, prevStart } = bounds(period, today);
  const from = zonedMidnight(start, tz);
  const prevFrom = zonedMidnight(prevStart, tz);
  const elapsed = now - from;
  const prevTo = new Date(prevFrom.getTime() + elapsed); // same stretch of the previous period
  const prevEndYmd = life.localYMD(new Date(prevTo.getTime() - 1), tz);

  const [cur, prev, days, prevDays, habitsCur, habitsPrev] = await Promise.all([
    countsBetween(userId, from, now),
    countsBetween(userId, prevFrom, prevTo),
    life.scoreRange(userId, start, today, tz, profile),
    life.scoreRange(userId, prevStart, prevEndYmd < prevStart ? prevStart : prevEndYmd, tz, profile),
    HabitEntry.countDocuments({ user: userId, completed: true, date: { $gte: start, $lte: today } }),
    HabitEntry.countDocuments({ user: userId, completed: true, date: { $gte: prevStart, $lte: prevEndYmd } }),
  ]);
  const avg = (list) => (list.length ? Math.round(list.reduce((s, d) => s + d.score, 0) / list.length) : 0);
  const value = {
    ...cur,
    habitCheckins: habitsCur,
    showedUp: days.filter((d) => d.score >= 40).length,
    avgScore: avg(days),
  };
  const previous = {
    ...prev,
    habitCheckins: habitsPrev,
    showedUp: prevDays.filter((d) => d.score >= 40).length,
    avgScore: avg(prevDays),
  };
  // A small series for sparklines: per-day score inside the period.
  const series = days.map((d) => ({ date: d.date, score: d.score, focus: d.focusMinutes }));
  return { period, from: start, to: today, value, previous, series };
}

/** Private recap for the dashboard: every period, every metric. */
async function recap(userId, { tz = "UTC" } = {}) {
  const now = new Date();
  const today = life.localYMD(now, tz);
  const profile = await life.getProfile(userId);
  const plain = profile.toObject ? profile.toObject() : profile;
  const periods = {};
  for (const p of PERIODS) periods[p] = await periodRecap(userId, p, today, tz, plain, now);
  return { today, metrics: METRICS, periods };
}

/** Public subset, filtered by the owner's portfolio settings. */
async function publicRecap(userId, settings = {}, tz = "UTC") {
  const metrics = (settings.metrics?.length ? settings.metrics : ["studyMinutes", "tasksDone", "booksFinished", "placesVisited"]).filter((k) =>
    PUBLIC_METRICS.includes(k)
  );
  const periods = (settings.periods?.length ? settings.periods : ["week", "month", "year"]).filter((p) => PERIODS.includes(p));
  if (!metrics.length || !periods.length) return null;
  const now = new Date();
  const today = life.localYMD(now, tz);
  const profile = await life.getProfile(userId);
  const plain = profile.toObject ? profile.toObject() : profile;
  const out = {};
  for (const p of periods) {
    const r = await periodRecap(userId, p, today, tz, plain, now);
    out[p] = Object.fromEntries(metrics.map((k) => [k, r.value[k] ?? 0]));
  }
  return {
    title: settings.title || "What I've been up to",
    subtitle: settings.subtitle || "",
    metrics: METRICS.filter((m) => metrics.includes(m.key)).map(({ key, label, unit }) => ({ key, label, unit })),
    periods,
    values: out,
    updatedAt: now,
  };
}

module.exports = { recap, publicRecap, METRICS, PUBLIC_METRICS, PERIODS, zonedMidnight };
