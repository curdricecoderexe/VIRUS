"use strict";

const Habit = require("../models/Habit");
const HabitEntry = require("../models/HabitEntry");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const { crudService } = require("../utils/crud");

const base = crudService(Habit, {
  searchFields: ["name", "description"],
  allowedFilters: { category: {}, active: {} },
  defaultSort: "order",
  titleField: "name",
});

// ── date helpers (UTC calendar days, YYYY-MM-DD strings) ──
const DAY_MS = 86400000;
const toYMD = (d) => d.toISOString().slice(0, 10);
const fromYMD = (s) => new Date(`${s}T00:00:00.000Z`);
const todayYMD = () => toYMD(new Date());
const addDays = (s, n) => toYMD(new Date(fromYMD(s).getTime() + n * DAY_MS));
/** Monday-anchored week index (epoch 1970-01-01 was a Thursday). */
const weekIndex = (s) => Math.floor((Math.floor(fromYMD(s).getTime() / DAY_MS) + 3) / 7);
/** YYYY-MM-DD of the Monday that starts `s`'s week. */
const weekStartYMD = (s) => {
  const dow = (fromYMD(s).getUTCDay() + 6) % 7; // Mon=0 … Sun=6
  return addDays(s, -dow);
};
/** Continuous month index (year * 12 + month), so `- 1` always means "previous month". */
const monthIndex = (s) => {
  const d = fromYMD(s);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
};
const yearIndex = (s) => fromYMD(s).getUTCFullYear();
/** Period-index function for each non-daily frequency type. */
const PERIOD_INDEX = { weekly: weekIndex, monthly: monthIndex, yearly: yearIndex };

/** Flat form input → the nested doc shape the model stores. */
function shapeInput(data) {
  const out = { ...data };
  const freq = {};
  if (data.frequency !== undefined) freq.type = data.frequency;
  if (data.target !== undefined) freq.target = data.target;
  if (data.days !== undefined) freq.days = data.days;
  delete out.frequency;
  delete out.target;
  delete out.days;
  if (Object.keys(freq).length) out.frequency = freq;
  if (data.archived !== undefined) {
    out.archivedAt = data.archived ? new Date() : null;
    out.active = !data.archived;
    delete out.archived;
  }
  return out;
}

function isDueOn(habit, ymdStr) {
  if (habit.frequency?.type !== "weekly") return true;
  const days = habit.frequency?.days || [];
  if (!days.length) return true;
  return days.includes(fromYMD(ymdStr).getUTCDay());
}

/** How many completions a habit "should" have racked up between two dates, given its frequency. */
function expectedCompletions(habit, startYMD, endYMD) {
  if (startYMD > endYMD) return 0;
  const target = habit.frequency?.target || 1;
  const periodFn = PERIOD_INDEX[habit.frequency?.type];
  if (periodFn) return (periodFn(endYMD) - periodFn(startYMD) + 1) * target;
  let count = 0;
  for (let d = startYMD; d <= endYMD; d = addDays(d, 1)) {
    if (isDueOn(habit, d)) count += 1;
  }
  return count;
}

/** Recompute the denormalised `stats` cache from this habit's entries. */
async function recomputeStats(habit) {
  const rows = await HabitEntry.find({ habit: habit._id, completed: true })
    .select("date")
    .lean();
  const done = new Set(rows.map((r) => r.date));
  const sorted = [...done].sort();
  const total = rows.length;
  const lastCompletedOn = sorted[sorted.length - 1] || null;
  const today = todayYMD();

  let current = 0;
  let longest = 0;

  if (sorted.length) {
    const periodFn = PERIOD_INDEX[habit.frequency?.type];
    if (periodFn) {
      // weekly / monthly / yearly: a period "counts" once it hits the target.
      const target = habit.frequency?.target || 1;
      const perPeriod = new Map();
      for (const d of done) {
        const p = periodFn(d);
        perPeriod.set(p, (perPeriod.get(p) || 0) + 1);
      }
      const met = (p) => (perPeriod.get(p) || 0) >= target;
      let p = periodFn(today);
      if (!met(p)) p -= 1; // current period still in progress
      while (met(p)) {
        current += 1;
        p -= 1;
      }
      const first = periodFn(sorted[0]);
      const last = periodFn(today);
      let run = 0;
      for (let i = first; i <= last; i += 1) {
        if (met(i)) {
          run += 1;
          longest = Math.max(longest, run);
        } else {
          run = 0;
        }
      }
    } else {
      // daily (rest days from frequency.days don't break the streak)
      let cursor = today;
      if (!done.has(cursor)) cursor = addDays(cursor, -1);
      while (cursor >= sorted[0]) {
        if (isDueOn(habit, cursor)) {
          if (done.has(cursor)) current += 1;
          else break;
        }
        cursor = addDays(cursor, -1);
      }
      let run = 0;
      for (let c = sorted[0]; c <= today; c = addDays(c, 1)) {
        if (!isDueOn(habit, c)) continue;
        if (done.has(c)) {
          run += 1;
          longest = Math.max(longest, run);
        } else {
          run = 0;
        }
      }
    }
  }

  longest = Math.max(longest, current);
  habit.stats = {
    currentStreak: current,
    longestStreak: longest,
    lastCompletedOn,
    totalCompletions: total,
  };
  await habit.save();
  return habit.stats;
}

// ── CRUD (flat-input aware) ──────────────────────────────
async function create(userId, data) {
  const last = await Habit.findOne({ user: userId }).sort({ order: -1 }).select("order");
  const habit = await Habit.create({
    ...shapeInput(data),
    user: userId,
    order: (last?.order ?? -1) + 1,
  });
  await activity.record({
    user: userId,
    type: "habit.created",
    entityType: "Habit",
    entityId: habit._id,
    title: habit.name,
  });
  return habit;
}

async function update(userId, id, data) {
  const habit = await base.getById(userId, id);
  Object.assign(habit, shapeInput(data));
  await habit.save();
  if (data.frequency !== undefined || data.target !== undefined || data.days !== undefined) {
    await recomputeStats(habit);
  }
  return habit;
}

async function remove(userId, id) {
  const habit = await base.getById(userId, id);
  await HabitEntry.deleteMany({ habit: habit._id });
  await habit.deleteOne();
  return true;
}

// ── completion tracking ──────────────────────────────────
async function check(userId, habitId, { date, value, completed, note } = {}) {
  const habit = await base.getById(userId, habitId);
  const day = date || todayYMD();
  if (day !== todayYMD()) throw ApiError.badRequest("Only today can be marked — past days are locked");

  const isComplete = completed !== undefined ? completed : true;
  const entry = await HabitEntry.findOneAndUpdate(
    { habit: habit._id, date: day },
    {
      $set: {
        user: userId,
        value: value ?? (isComplete ? habit.frequency?.target || 1 : 0),
        completed: isComplete,
        note: note ?? "",
      },
    },
    { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
  );

  const stats = await recomputeStats(habit);
  if (isComplete) {
    await activity.record({
      user: userId,
      type: "habit.completed",
      entityType: "Habit",
      entityId: habit._id,
      title: habit.name,
      meta: { date: day },
    });
  }
  return { entry, habit, stats };
}

async function uncheck(userId, habitId, date) {
  const habit = await base.getById(userId, habitId);
  const day = date || todayYMD();
  if (day !== todayYMD()) throw ApiError.badRequest("Only today can be unmarked — past days are locked");
  await HabitEntry.deleteOne({ habit: habit._id, date: day });
  const stats = await recomputeStats(habit);
  return { habit, stats };
}

async function heatmap(userId, habitId, from, to) {
  const habit = await base.getById(userId, habitId);
  const end = to || todayYMD();
  const start = from || addDays(end, -363);
  const rows = await HabitEntry.find({
    habit: habit._id,
    date: { $gte: start, $lte: end },
  })
    .select("date value completed")
    .sort({ date: 1 })
    .lean();
  return {
    from: start,
    to: end,
    days: rows.map((r) => ({ date: r.date, value: r.value, completed: r.completed })),
  };
}

/** Cross-habit consistency summary — powers the page header + dashboard widget. */
async function stats(userId) {
  const habits = await Habit.find({ user: userId, active: true, archivedAt: null }).sort({
    order: 1,
  });
  const today = todayYMD();
  const weekStart = weekStartYMD(today);

  const weekRows = await HabitEntry.find({
    user: userId,
    completed: true,
    date: { $gte: weekStart, $lte: today },
  })
    .select("habit date")
    .lean();

  const doneByHabit = new Map();
  for (const r of weekRows) {
    const k = String(r.habit);
    if (!doneByHabit.has(k)) doneByHabit.set(k, new Set());
    doneByHabit.get(k).add(r.date);
  }

  const daysElapsed = Math.round((fromYMD(today) - fromYMD(weekStart)) / DAY_MS) + 1;
  let currentStreak = 0;
  let longestStreak = 0;
  let todayDone = 0;
  let todayTotal = 0;
  let dailyExpected = 0;
  let dailyCompleted = 0;

  const perHabit = habits.map((h) => {
    const done = doneByHabit.get(String(h._id)) || new Set();
    const doneToday = done.has(today);
    const dueToday = isDueOn(h, today);
    if (dueToday) todayTotal += 1;
    if (doneToday) todayDone += 1;
    currentStreak = Math.max(currentStreak, h.stats?.currentStreak || 0);
    longestStreak = Math.max(longestStreak, h.stats?.longestStreak || 0);

    if (!h.frequency?.type || h.frequency.type === "daily") {
      for (let i = 0; i < daysElapsed; i += 1) {
        const d = addDays(weekStart, i);
        if (isDueOn(h, d)) {
          dailyExpected += 1;
          if (done.has(d)) dailyCompleted += 1;
        }
      }
    }

    return {
      id: String(h._id),
      name: h.name,
      color: h.color,
      icon: h.icon,
      frequency: h.frequency?.type || "daily",
      dueToday,
      doneToday,
      weekCount: done.size,
      currentStreak: h.stats?.currentStreak || 0,
      longestStreak: h.stats?.longestStreak || 0,
    };
  });

  const weekConsistency = dailyExpected
    ? Math.round((dailyCompleted / dailyExpected) * 100)
    : 0;

  return {
    currentStreak,
    longestStreak,
    weekConsistency,
    today: { done: todayDone, total: todayTotal },
    habitCount: habits.length,
    habits: perHabit,
  };
}

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Mon … Sun (getUTCDay has Sun=0)
const WEEKDAY_LABELS = { 0: "Sun", 1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat" };

/** Deep-dive analytics for the Consistency page: trends, breakdowns, per-habit history. */
async function analytics(userId) {
  const habits = await Habit.find({ user: userId }).sort({ order: 1 }).lean();
  const entries = await HabitEntry.find({ user: userId, completed: true })
    .select("habit date")
    .lean();
  const today = todayYMD();

  const entriesByHabit = new Map();
  const countByDate = new Map();
  const countByMonth = new Map();
  const weekdayCounts = Array(7).fill(0);
  for (const e of entries) {
    const k = String(e.habit);
    if (!entriesByHabit.has(k)) entriesByHabit.set(k, 0);
    entriesByHabit.set(k, entriesByHabit.get(k) + 1);
    countByDate.set(e.date, (countByDate.get(e.date) || 0) + 1);
    countByMonth.set(e.date.slice(0, 7), (countByMonth.get(e.date.slice(0, 7)) || 0) + 1);
    weekdayCounts[fromYMD(e.date).getUTCDay()] += 1;
  }

  const dailyTrend = [];
  for (let i = 29; i >= 0; i -= 1) {
    const d = addDays(today, -i);
    dailyTrend.push({ date: d, count: countByDate.get(d) || 0 });
  }

  const monthlyTrend = [];
  const [ty, tm] = today.split("-").map(Number);
  for (let i = 11; i >= 0; i -= 1) {
    const idx = ty * 12 + (tm - 1) - i;
    const y = Math.floor(idx / 12);
    const key = `${y}-${String((idx % 12) + 1).padStart(2, "0")}`;
    monthlyTrend.push({ month: key, count: countByMonth.get(key) || 0 });
  }

  const weekdayTotal = weekdayCounts.reduce((a, b) => a + b, 0) || 1;
  const weekdayBreakdown = WEEKDAY_ORDER.map((d) => ({
    day: d,
    label: WEEKDAY_LABELS[d],
    count: weekdayCounts[d],
    pct: Math.round((weekdayCounts[d] / weekdayTotal) * 100),
  }));

  const tagCounts = new Map();
  const typeCounts = { habit: 0, learning: 0 };
  const typeCompletions = { habit: 0, learning: 0 };
  let totalExpected = 0;
  let bestStreak = null;

  const perHabit = habits.map((h) => {
    const id = String(h._id);
    const type = h.type || "habit";
    for (const t of h.category || []) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    typeCounts[type] = (typeCounts[type] || 0) + 1;
    const completions = entriesByHabit.get(id) || 0;
    typeCompletions[type] = (typeCompletions[type] || 0) + completions;

    const createdYMD = toYMD(new Date(h.createdAt));
    const daysSinceCreation = Math.floor((fromYMD(today) - fromYMD(createdYMD)) / DAY_MS) + 1;
    const expected = expectedCompletions(h, createdYMD, today);
    totalExpected += expected;
    const longestStreak = h.stats?.longestStreak || 0;
    if (!bestStreak || longestStreak > bestStreak.value) {
      bestStreak = { value: longestStreak, habitId: id, habitName: h.name, color: h.color };
    }

    return {
      id,
      name: h.name,
      color: h.color,
      type,
      category: h.category || [],
      frequency: h.frequency?.type || "daily",
      active: h.active,
      createdAt: h.createdAt,
      daysSinceCreation,
      totalCompletions: completions,
      completionRate: expected ? Math.min(100, Math.round((completions / expected) * 100)) : 0,
      currentStreak: h.stats?.currentStreak || 0,
      longestStreak,
    };
  });

  const categoryBreakdown = [...tagCounts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);

  const typeBreakdown = ["habit", "learning"].map((type) => ({
    type,
    habitCount: typeCounts[type] || 0,
    completions: typeCompletions[type] || 0,
  }));

  const createdTimes = habits.map((h) => new Date(h.createdAt).getTime());
  const earliestCreatedAt = createdTimes.length ? new Date(Math.min(...createdTimes)) : null;
  const daysFollowing = earliestCreatedAt
    ? Math.floor((fromYMD(today) - fromYMD(toYMD(earliestCreatedAt))) / DAY_MS) + 1
    : 0;

  return {
    totals: {
      totalHabits: habits.length,
      activeHabits: habits.filter((h) => h.active).length,
      totalCompletions: entries.length,
      overallCompletionRate: totalExpected ? Math.round((entries.length / totalExpected) * 100) : 0,
      longestStreakEver: bestStreak,
      earliestCreatedAt,
      daysFollowing,
    },
    dailyTrend,
    monthlyTrend,
    weekdayBreakdown,
    categoryBreakdown,
    typeBreakdown,
    perHabit,
  };
}

module.exports = {
  ...base,
  create,
  update,
  remove,
  check,
  uncheck,
  heatmap,
  stats,
  analytics,
  recomputeStats,
};
