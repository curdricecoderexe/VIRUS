"use strict";

const Task = require("../models/Task");
const calendarService = require("./calendar.service");
const reminderService = require("./reminder.service");
const habitService = require("./habit.service");

/**
 * The post-login greeting + "what matters today" snapshot. Read-only, cheap,
 * safe to call on every dashboard load.
 */

function greetingFor(name) {
  const h = new Date().getHours();
  const part = h < 5 ? "Hello" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const first = String(name || "").trim().split(/\s+/)[0] || "there";
  return `${part}, ${first}`;
}

async function build(user) {
  const userId = String(user.id || user._id);
  const now = new Date();
  const startToday = new Date(new Date().setHours(0, 0, 0, 0));
  const endToday = new Date(new Date().setHours(23, 59, 59, 999));

  const [dueToday, overdueCount, events, reminders, habits] = await Promise.all([
    Task.find({
      user: userId,
      status: { $ne: "DONE" },
      dueDate: { $gte: startToday, $lte: endToday },
    })
      .select("title priority")
      .sort({ priority: -1 })
      .limit(6)
      .lean(),
    Task.countDocuments({ user: userId, status: { $ne: "DONE" }, dueDate: { $lt: startToday } }),
    calendarService.agenda(userId, { days: 1, limit: 5 }).catch(() => []),
    reminderService.list(userId, { due: "today", limit: 8 }).catch(() => ({ items: [] })),
    habitService.stats(userId).catch(() => ({ today: { done: 0, total: 0 } })),
  ]);

  const todaysEvents = (events || []).filter((e) => new Date(e.start) <= endToday);
  const reminderItems = reminders.items || [];
  const habitsRemaining = Math.max(0, (habits.today?.total || 0) - (habits.today?.done || 0));

  const bits = [];
  if (dueToday.length) bits.push(`${dueToday.length} task${dueToday.length > 1 ? "s" : ""} due today`);
  if (overdueCount) bits.push(`${overdueCount} overdue`);
  if (todaysEvents.length) bits.push(`${todaysEvents.length} event${todaysEvents.length > 1 ? "s" : ""}`);
  if (reminderItems.length) bits.push(`${reminderItems.length} reminder${reminderItems.length > 1 ? "s" : ""}`);
  if (habitsRemaining) bits.push(`${habitsRemaining} habit${habitsRemaining > 1 ? "s" : ""} to check off`);

  const summary = bits.length
    ? `You have ${joinList(bits)}.`
    : "Nothing scheduled — a clear day.";

  return {
    greeting: greetingFor(user.name),
    dateLabel: now.toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
    summary,
    focus: {
      tasksDueToday: dueToday.map((t) => ({ id: String(t._id), title: t.title, priority: t.priority })),
      overdueTasks: overdueCount,
      events: todaysEvents.map((e) => ({ id: e.id, title: e.title, start: e.start, allDay: e.allDay })),
      reminders: reminderItems.map((r) => ({ id: String(r._id || r.id), title: r.title, dueAt: r.dueAt })),
      habitsRemaining,
    },
  };
}

function joinList(arr) {
  if (arr.length === 1) return arr[0];
  return `${arr.slice(0, -1).join(", ")} and ${arr[arr.length - 1]}`;
}

module.exports = { build, greetingFor };
