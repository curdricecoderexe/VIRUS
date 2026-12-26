"use strict";

const mongoose = require("mongoose");
const AnalyticsRollup = require("../models/AnalyticsRollup");
const ApiError = require("../utils/ApiError");

const oid = (id) => new mongoose.Types.ObjectId(String(id));
const UNIT = { day: "day", week: "week", month: "month", year: "year" };

// ── date helpers ─────────────────────────────────────────
function startOfPeriod(date, grain) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  if (grain === "week") {
    const dow = (d.getUTCDay() + 6) % 7; // Mon=0
    d.setUTCDate(d.getUTCDate() - dow);
  } else if (grain === "month") {
    d.setUTCDate(1);
  } else if (grain === "year") {
    d.setUTCMonth(0, 1);
  }
  return d;
}
function stepPeriod(date, grain, n = 1) {
  const d = new Date(date);
  if (grain === "day") d.setUTCDate(d.getUTCDate() + n);
  else if (grain === "week") d.setUTCDate(d.getUTCDate() + n * 7);
  else if (grain === "month") d.setUTCMonth(d.getUTCMonth() + n);
  else if (grain === "year") d.setUTCFullYear(d.getUTCFullYear() + n);
  return d;
}
function bucketList(from, to, grain) {
  const out = [];
  let cur = startOfPeriod(from, grain);
  const end = startOfPeriod(to, grain);
  let guard = 0;
  while (cur <= end && guard++ < 500) {
    out.push(new Date(cur));
    cur = stepPeriod(cur, grain, 1);
  }
  return out;
}

// ── metric registry ─────────────────────────────────────
/** Each collector runs one $dateTrunc group and returns [{ bucket, value, breakdown }]. */
function dateField(path, grain, fromString = false) {
  const src = fromString ? { $dateFromString: { dateString: `$${path}` } } : `$${path}`;
  const trunc = { date: src, unit: UNIT[grain], binSize: 1, timezone: "UTC" };
  if (grain === "week") trunc.startOfWeek = "monday"; // match startOfPeriod()
  return { $dateTrunc: trunc };
}

async function groupBy(Model, match, grain, datePath, opts = {}) {
  const { fromString = false, sumField = null, breakdownField = null } = opts;
  const rows = await Model.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          b: dateField(datePath, grain, fromString),
          ...(breakdownField ? { k: `$${breakdownField}` } : {}),
        },
        value: sumField ? { $sum: `$${sumField}` } : { $sum: 1 },
      },
    },
  ]);
  const byBucket = new Map();
  for (const r of rows) {
    const key = new Date(r._id.b).getTime();
    if (!byBucket.has(key)) byBucket.set(key, { bucket: new Date(r._id.b), value: 0, breakdown: {} });
    const entry = byBucket.get(key);
    entry.value += r.value;
    if (breakdownField && r._id.k != null) entry.breakdown[String(r._id.k)] = r.value;
  }
  return [...byBucket.values()];
}

const METRICS = {
  "tasks.completed": (uid, { from, to, grain }) =>
    groupBy(
      require("../models/Task"),
      { user: oid(uid), status: "DONE", completedAt: { $gte: from, $lte: to } },
      grain,
      "completedAt",
    ),
  "tasks.created": (uid, { from, to, grain }) =>
    groupBy(require("../models/Task"), { user: oid(uid), createdAt: { $gte: from, $lte: to } }, grain, "createdAt"),
  "habits.completions": (uid, { from, to, grain }) =>
    groupBy(
      require("../models/HabitEntry"),
      {
        user: oid(uid),
        completed: true,
        date: { $gte: from.toISOString().slice(0, 10), $lte: to.toISOString().slice(0, 10) },
      },
      grain,
      "date",
      { fromString: true },
    ),
  "notes.created": (uid, { from, to, grain }) =>
    groupBy(require("../models/Note"), { user: oid(uid), createdAt: { $gte: from, $lte: to } }, grain, "createdAt"),
  "finance.expense": (uid, { from, to, grain }) =>
    groupBy(
      require("../models/Transaction"),
      { user: oid(uid), kind: "expense", date: { $gte: from, $lte: to } },
      grain,
      "date",
      { sumField: "amount" },
    ),
  "finance.income": (uid, { from, to, grain }) =>
    groupBy(
      require("../models/Transaction"),
      { user: oid(uid), kind: "income", date: { $gte: from, $lte: to } },
      grain,
      "date",
      { sumField: "amount" },
    ),
  "activity.total": (uid, { from, to, grain }) =>
    groupBy(require("../models/ActivityLog"), { user: oid(uid), at: { $gte: from, $lte: to } }, grain, "at"),
};

// ── cached series ────────────────────────────────────────
async function series(userId, metric, { grain = "week", from, to } = {}) {
  if (!METRICS[metric]) throw ApiError.badRequest(`Unknown metric "${metric}"`);
  grain = UNIT[grain] ? grain : "week";
  const end = to ? new Date(to) : new Date();
  const start = from
    ? new Date(from)
    : stepPeriod(startOfPeriod(end, grain), grain, grain === "day" ? -364 : -11);

  const buckets = bucketList(start, end, grain);
  const nowBucket = startOfPeriod(new Date(), grain).getTime();

  const cached = await AnalyticsRollup.find({
    user: oid(userId),
    metric,
    grain,
    bucket: { $gte: buckets[0], $lte: buckets[buckets.length - 1] },
  }).lean();
  const map = new Map(cached.map((r) => [new Date(r.bucket).getTime(), r]));

  const stale = buckets.filter((b) => !map.has(b.getTime()) || b.getTime() >= nowBucket);
  if (stale.length) {
    // collector range must cover the *full* span of every stale bucket, so the
    // upper bound is the end of the last period, not its start.
    const collectTo = stepPeriod(buckets[buckets.length - 1], grain, 1);
    const fresh = await METRICS[metric](userId, { from: stale[0], to: collectTo, grain });
    const freshMap = new Map(fresh.map((f) => [new Date(f.bucket).getTime(), f]));
    const ops = stale.map((b) => {
      const f = freshMap.get(b.getTime());
      return {
        updateOne: {
          filter: { user: oid(userId), metric, grain, bucket: b },
          update: { $set: { value: f?.value || 0, breakdown: f?.breakdown || {}, computedAt: new Date() } },
          upsert: true,
        },
      };
    });
    if (ops.length) await AnalyticsRollup.bulkWrite(ops, { ordered: false });
    for (const b of stale) {
      const f = freshMap.get(b.getTime());
      map.set(b.getTime(), { bucket: b, value: f?.value || 0, breakdown: f?.breakdown || {} });
    }
  }

  return {
    metric,
    grain,
    points: buckets.map((b) => {
      const r = map.get(b.getTime());
      return { bucket: b, value: r?.value || 0, breakdown: r?.breakdown || {} };
    }),
  };
}

function sumRange(points, sinceIdx) {
  return points.slice(sinceIdx).reduce((s, p) => s + p.value, 0);
}

async function overview(userId, grain = "week") {
  const metrics = [
    "tasks.completed",
    "habits.completions",
    "notes.created",
    "finance.expense",
    "finance.income",
    "activity.total",
  ];
  const results = await Promise.all(metrics.map((m) => series(userId, m, { grain })));
  const byMetric = Object.fromEntries(results.map((r) => [r.metric, r.points]));

  const totals = {};
  for (const [m, pts] of Object.entries(byMetric)) {
    const cur = pts[pts.length - 1]?.value || 0;
    const prev = pts[pts.length - 2]?.value || 0;
    totals[m] = { current: cur, previous: prev, delta: prev ? Math.round(((cur - prev) / prev) * 100) : null };
  }

  return { grain, totals, series: byMetric };
}

async function heatmap(userId, kind) {
  const metric =
    kind === "tasks" ? "tasks.completed" : kind === "habits" ? "habits.completions" : "activity.total";
  const end = new Date();
  const start = new Date(end.getTime() - 364 * 86400000);
  const { points } = await series(userId, metric, { grain: "day", from: start, to: end });
  return {
    kind,
    metric,
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
    days: points
      .filter((p) => p.value > 0)
      .map((p) => ({ date: p.bucket.toISOString().slice(0, 10), value: p.value, completed: true })),
  };
}

async function github(userId) {
  const Integration = require("../models/Integration");
  const conn = await Integration.findOne({ user: userId, provider: "github" }).lean();
  if (!conn) {
    return {
      connected: false,
      pending: true,
      note: "Connect GitHub in Settings → Integrations to see contribution stats here.",
      contributions: [],
    };
  }
  const end = new Date();
  const start = new Date(end.getTime() - 364 * 86400000);
  const rows = await AnalyticsRollup.find({
    user: oid(userId),
    metric: "github.contributions",
    grain: "day",
    bucket: { $gte: start, $lte: end },
  })
    .sort({ bucket: 1 })
    .lean();
  return {
    connected: true,
    account: conn.account,
    lastSyncAt: conn.lastSyncAt,
    summary: conn.lastSyncSummary || {},
    contributions: rows.map((r) => ({ date: r.bucket.toISOString().slice(0, 10), value: r.value, completed: true })),
  };
}

module.exports = { series, overview, heatmap, github, METRICS };
