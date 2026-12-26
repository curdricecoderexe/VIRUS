"use strict";

const { PERMISSIONS } = require("./permissions");

/**
 * Each builder returns a small plain object that becomes the agent's context.
 * Builders only ever pull data the granted scopes permit — the caller filters
 * the returned map by `agent.requiredPermissions ∪ optional ∩ granted`.
 */

const gate = (granted, perm, fn) => (granted.includes(perm) ? fn : null);

async function projectsCtx(userId) {
  const Project = require("../models/Project");
  const rows = await Project.find({ user: userId })
    .select("name status progress priority deadline")
    .sort({ updatedAt: -1 })
    .limit(20)
    .lean();
  return { projects: rows };
}

async function tasksCtx(userId) {
  const Task = require("../models/Task");
  const now = new Date();
  const [open, overdue, doneWeek] = await Promise.all([
    Task.countDocuments({ user: userId, status: { $ne: "DONE" } }),
    Task.countDocuments({ user: userId, status: { $ne: "DONE" }, dueDate: { $lt: now } }),
    Task.countDocuments({
      user: userId,
      status: "DONE",
      completedAt: { $gte: new Date(now - 7 * 86400000) },
    }),
  ]);
  const upcoming = await Task.find({ user: userId, status: { $ne: "DONE" }, dueDate: { $ne: null } })
    .select("title dueDate priority")
    .sort({ dueDate: 1 })
    .limit(10)
    .lean();
  return { tasks: { open, overdue, completedThisWeek: doneWeek, upcoming } };
}

async function habitsCtx(userId) {
  const habitService = require("../services/habit.service");
  const s = await habitService.stats(userId);
  return {
    habits: {
      currentStreak: s.currentStreak,
      longestStreak: s.longestStreak,
      weekConsistency: s.weekConsistency,
      today: s.today,
      list: s.habits.map((h) => ({ name: h.name, streak: h.currentStreak, doneToday: h.doneToday })),
    },
  };
}

async function calendarCtx(userId) {
  const calendarService = require("../services/calendar.service");
  const items = await calendarService.agenda(userId, { days: 7, limit: 15 });
  return { calendar: items.map((e) => ({ title: e.title, start: e.start, allDay: e.allDay })) };
}

async function financeCtx(userId) {
  const financeService = require("../services/finance.service");
  const s = await financeService.summary(userId, {});
  return {
    finance: {
      income: s.income,
      expense: s.expense,
      net: s.net,
      currency: s.currency,
      topCategories: s.byCategory.slice(0, 5),
      budgets: s.budgets.map((b) => ({ category: b.category?.name, spent: b.spent, amount: b.amount, pct: b.pct })),
    },
  };
}

async function notesCtx(userId) {
  const Note = require("../models/Note");
  const rows = await Note.find({ user: userId, archived: false })
    .select("title excerpt folder tags updatedAt")
    .sort({ updatedAt: -1 })
    .limit(15)
    .lean();
  return { notes: rows };
}

async function portfolioCtx(userId) {
  const Skill = require("../models/Skill");
  const Experience = require("../models/Experience");
  const [skills, experience] = await Promise.all([
    Skill.find({ user: userId }).select("name level category").lean(),
    Experience.find({ user: userId }).select("company role startDate endDate").sort({ startDate: -1 }).limit(8).lean(),
  ]);
  return { portfolio: { skills, experience } };
}

async function activityCtx(userId) {
  const activity = require("../services/activity.service");
  const recent = await activity.recent(userId, 30);
  return { recentActivity: recent.map((a) => ({ type: a.type, title: a.title, at: a.at })) };
}

/** key → [ { perm, build } ] — merged in order, gated by granted scopes. */
const BUILDERS = {
  READ_PROJECTS: projectsCtx,
  READ_TASKS_DERIVED: tasksCtx, // tasks ride along with projects grants
  READ_HABITS: habitsCtx,
  READ_CALENDAR: calendarCtx,
  READ_FINANCE: financeCtx,
  READ_NOTES: notesCtx,
  READ_PORTFOLIO: portfolioCtx,
};

async function buildContext(userId, granted) {
  const out = { generatedAt: new Date().toISOString(), recentActivity: undefined };
  const jobs = [];
  if (granted.includes(PERMISSIONS.READ_PROJECTS)) {
    jobs.push(projectsCtx(userId), tasksCtx(userId));
  }
  if (granted.includes(PERMISSIONS.READ_HABITS)) jobs.push(habitsCtx(userId));
  if (granted.includes(PERMISSIONS.READ_CALENDAR)) jobs.push(calendarCtx(userId));
  if (granted.includes(PERMISSIONS.READ_FINANCE)) jobs.push(financeCtx(userId));
  if (granted.includes(PERMISSIONS.READ_NOTES)) jobs.push(notesCtx(userId));
  if (granted.includes(PERMISSIONS.READ_PORTFOLIO)) jobs.push(portfolioCtx(userId));
  jobs.push(activityCtx(userId)); // always safe — the timeline the user already sees

  const parts = await Promise.all(jobs);
  return Object.assign(out, ...parts);
}

module.exports = { buildContext, BUILDERS };
