"use strict";

const logger = require("../utils/logger");

/**
 * Dashboard aggregator.
 *
 * Each widget has a provider that returns a small, stable payload. Providers for
 * modules that haven't been built yet return an empty-but-correct shape and set
 * `pending: true` so the UI can show "coming in a later phase" instead of an
 * error. As each feature phase lands, its provider body is filled in — nothing
 * else here changes.
 */

const DEFAULT_LAYOUT = [
  { key: "tasks", visible: true, order: 0, span: 1 },
  { key: "calendar", visible: true, order: 1, span: 1 },
  { key: "streak", visible: true, order: 2, span: 1 },
  { key: "projects", visible: true, order: 3, span: 2 },
  { key: "productivity", visible: true, order: 4, span: 1 },
  { key: "finance", visible: true, order: 5, span: 1 },
  { key: "notes", visible: true, order: 6, span: 1 },
  { key: "files", visible: true, order: 7, span: 1 },
  { key: "calls", visible: true, order: 8, span: 1 },
  { key: "bookmarks", visible: true, order: 9, span: 1 },
  { key: "reminders", visible: true, order: 10, span: 1 },
  { key: "ai", visible: true, order: 11, span: 2 },
];

const WIDGET_KEYS = DEFAULT_LAYOUT.map((w) => w.key);

// ── Providers ────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
const providers = {
  async tasks(ctx) {
    const Task = require("../models/Task");
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const [items, todo, inProgress, done] = await Promise.all([
      Task.find({
        user: ctx.userId,
        status: { $ne: "DONE" },
        dueDate: { $lte: end },
      })
        .select("title status dueDate priority project")
        .sort({ dueDate: 1 })
        .limit(8)
        .lean(),
      Task.countDocuments({ user: ctx.userId, status: "TODO" }),
      Task.countDocuments({ user: ctx.userId, status: "IN_PROGRESS" }),
      Task.countDocuments({
        user: ctx.userId,
        status: "DONE",
        completedAt: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
      }),
    ]);
    return {
      items: items.map((t) => ({
        id: String(t._id),
        title: t.title,
        status: t.status,
        dueDate: t.dueDate,
        overdue: t.dueDate && new Date(t.dueDate) < new Date(new Date().setHours(0, 0, 0, 0)),
      })),
      counts: { todo, inProgress, doneToday: done },
    };
  },
  async calendar(ctx) {
    const calendarService = require("./calendar.service");
    const items = await calendarService.agenda(ctx.userId, { days: 7, limit: 5 });
    return {
      items: items.map((e) => ({
        id: e.id,
        title: e.title,
        start: e.start,
        allDay: e.allDay,
      })),
    };
  },
  async streak(ctx) {
    const habitService = require("./habit.service");
    const s = await habitService.stats(ctx.userId);
    return {
      current: s.currentStreak,
      longest: s.longestStreak,
      weekConsistency: s.weekConsistency,
      todayDone: s.today.done,
      todayTotal: s.today.total,
      habitCount: s.habitCount,
    };
  },
  async projects(ctx) {
    const Project = require("../models/Project");
    const rows = await Project.find({
      user: ctx.userId,
      status: { $in: ["PLANNED", "ACTIVE", "ON_HOLD"] },
    })
      .select("name progress status deadline")
      .sort({ status: 1, updatedAt: -1 })
      .limit(6)
      .lean();
    const activeCount = await Project.countDocuments({
      user: ctx.userId,
      status: "ACTIVE",
    });
    return {
      items: rows.map((p) => ({
        id: String(p._id),
        name: p.name,
        progress: p.progress || 0,
        status: p.status,
      })),
      activeCount,
    };
  },
  async productivity(ctx) {
    const analyticsService = require("./analytics.service");
    const Task = require("../models/Task");
    const weekAgo = new Date(Date.now() - 7 * 86400000);
    const [{ points }, timeRow] = await Promise.all([
      analyticsService.series(ctx.userId, "tasks.completed", { grain: "day", from: weekAgo }),
      Task.aggregate([
        {
          $match: {
            user: require("mongoose").Types.ObjectId.createFromHexString(String(ctx.userId)),
            updatedAt: { $gte: weekAgo },
          },
        },
        { $group: { _id: null, mins: { $sum: "$actualMinutes" } } },
      ]),
    ]);
    return {
      tasksCompleted7d: points.reduce((s, p) => s + p.value, 0),
      hoursTracked7d: Math.round(((timeRow[0]?.mins || 0) / 60) * 10) / 10,
      series: points.map((p) => ({ date: p.bucket.toISOString().slice(0, 10), value: p.value })),
    };
  },
  async finance(ctx) {
    const financeService = require("./finance.service");
    const s = await financeService.summary(ctx.userId, {});
    return {
      income: s.income,
      expense: s.expense,
      net: s.net,
      currency: s.currency,
      overBudget: s.budgets.filter((b) => b.pct > 100).length,
    };
  },
  async notes(ctx) {
    const Note = require("../models/Note");
    const rows = await Note.find({ user: ctx.userId, archived: false })
      .select("title updatedAt")
      .sort({ updatedAt: -1 })
      .limit(5)
      .lean();
    return { items: rows.map((n) => ({ id: String(n._id), title: n.title })) };
  },
  async files(ctx) {
    const File = require("../models/File");
    const rows = await File.find({ user: ctx.userId, archived: false })
      .select("name createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();
    return { items: rows.map((f) => ({ id: String(f._id), name: f.name })) };
  },
  async calls(ctx) {
    const Interaction = require("../models/Interaction");
    const rows = await Interaction.find({ user: ctx.userId })
      .select("type purpose date contact followUpDate followUpDone")
      .sort({ date: -1 })
      .limit(5)
      .populate({ path: "contact", select: "name" })
      .lean();
    const followUpsDue = await Interaction.countDocuments({
      user: ctx.userId,
      followUpDate: { $ne: null, $lte: new Date() },
      followUpDone: false,
    });
    return {
      items: rows.map((i) => ({
        id: String(i._id),
        person: i.contact?.name || "Unknown",
        type: i.type,
      })),
      followUpsDue,
    };
  },
  async bookmarks(ctx) {
    const Bookmark = require("../models/Bookmark");
    const rows = await Bookmark.find({ user: ctx.userId, archived: false })
      .select("title url favorite createdAt")
      .sort({ favorite: -1, createdAt: -1 })
      .limit(5)
      .lean();
    return { items: rows.map((b) => ({ id: String(b._id), title: b.title || b.url })) };
  },
  async reminders(ctx) {
    const reminderService = require("./reminder.service");
    const s = await reminderService.upcomingSummary(ctx.userId);
    return {
      items: s.upcoming.map((r) => ({ id: String(r._id), title: r.title, dueAt: r.dueAt })),
      overdue: s.overdue,
      today: s.today,
    };
  },
  async ai(ctx) {
    const agentService = require("./agent.service");
    const review = await agentService.latestDailyReview(ctx.userId);
    if (!review) return { pending: true, items: [], generatedAt: null };
    const lines = String(review.output)
      .split("\n")
      .map((l) => l.replace(/^[-*\d.\s]+/, "").trim())
      .filter((l) => l.length > 3)
      .slice(0, 5);
    return { items: lines.map((text) => ({ text })), generatedAt: review.startedAt };
  },
};

// ── Layout ───────────────────────────────────────────────
function normalizeLayout(stored) {
  const byKey = new Map((stored || []).map((w) => [w.key, w]));
  return DEFAULT_LAYOUT.map((def) => {
    const s = byKey.get(def.key);
    return {
      key: def.key,
      visible: s ? s.visible !== false : def.visible,
      order: s && Number.isFinite(s.order) ? s.order : def.order,
      span: s && (s.span === 1 || s.span === 2) ? s.span : def.span,
    };
  }).sort((a, b) => a.order - b.order);
}

/** Validate + canonicalise an incoming layout before persisting. */
function sanitizeLayout(input) {
  if (!Array.isArray(input)) return null;
  const seen = new Set();
  const clean = [];
  input.forEach((w, i) => {
    if (!w || !WIDGET_KEYS.includes(w.key) || seen.has(w.key)) return;
    seen.add(w.key);
    clean.push({
      key: w.key,
      visible: w.visible !== false,
      order: Number.isFinite(w.order) ? Math.trunc(w.order) : i,
      span: w.span === 2 ? 2 : 1,
    });
  });
  // include any keys the client omitted, at the end
  WIDGET_KEYS.forEach((key) => {
    if (!seen.has(key)) {
      const def = DEFAULT_LAYOUT.find((d) => d.key === key);
      clean.push({ ...def, order: clean.length });
    }
  });
  return clean.map((w, i) => ({ ...w, order: i }));
}

// ── Public API ───────────────────────────────────────────
async function getDashboard(user, requestedKeys) {
  const layout = normalizeLayout(user.preferences?.dashboardLayout);

  const wanted = (
    requestedKeys?.length
      ? requestedKeys.filter((k) => WIDGET_KEYS.includes(k))
      : layout.filter((w) => w.visible).map((w) => w.key)
  );

  const ctx = { user, userId: String(user._id || user.id) };
  const results = await Promise.allSettled(
    wanted.map(async (key) => [key, await providers[key](ctx)])
  );

  const widgets = {};
  results.forEach((r, i) => {
    const key = wanted[i];
    if (r.status === "fulfilled") {
      widgets[key] = r.value[1];
    } else {
      logger.warn({ err: r.reason, widget: key }, "dashboard widget failed");
      widgets[key] = { error: true };
    }
  });

  return {
    date: new Date().toISOString(),
    layout,
    widgets,
  };
}

async function saveLayout(userDoc, layoutInput) {
  const clean = sanitizeLayout(layoutInput);
  if (!clean) return null;
  userDoc.preferences.dashboardLayout = clean;
  await userDoc.save();
  return normalizeLayout(clean);
}

module.exports = {
  DEFAULT_LAYOUT,
  WIDGET_KEYS,
  getDashboard,
  saveLayout,
  normalizeLayout,
};
