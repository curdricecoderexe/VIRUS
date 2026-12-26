"use strict";

/**
 * Development convenience seed. Idempotent-ish: creates starter categories for
 * every kind and a couple of intro feed items for the owner account.
 *
 *   npm --prefix BE run seed:dev
 */

const { connectDB, disconnectDB } = require("../config/db");
const logger = require("../utils/logger");
const User = require("../models/User");
const categoryService = require("../services/category.service");
const activityService = require("../services/activity.service");
const notificationService = require("../services/notification.service");
const habitService = require("../services/habit.service");
const Habit = require("../models/Habit");
const HabitEntry = require("../models/HabitEntry");
const noteService = require("../services/note.service");
const Note = require("../models/Note");
const calendarService = require("../services/calendar.service");
const CalendarEvent = require("../models/CalendarEvent");
const financeService = require("../services/finance.service");
const Transaction = require("../models/Transaction");
const Bookmark = require("../models/Bookmark");
const contactService = require("../services/contact.service");
const Contact = require("../models/Contact");
const reminderService = require("../services/reminder.service");
const Reminder = require("../models/Reminder");
const promptService = require("../services/prompt.service");
const Prompt = require("../models/Prompt");
const { CATEGORY_KIND } = require("../constants");

async function seedPrompts(ownerId) {
  if (await Prompt.exists({ user: ownerId })) {
    logger.info("Prompts already present — skipping prompt seed");
    return;
  }
  await promptService.create(ownerId, {
    title: "Summarise for an audience",
    model: "claude-sonnet-5",
    tags: ["writing", "summarise"],
    body:
      "You are a skilled editor.\n\nSummarise the following for a {{audience}} audience in about {{length}} words:\n\n{{content}}\n\nReturn a single tight paragraph.",
  });
  await promptService.create(ownerId, {
    title: "Code review checklist",
    model: "claude-sonnet-5",
    tags: ["code"],
    body:
      "Review this {{language}} change for correctness, readability and edge cases. List concrete issues, most important first.\n\n{{diff}}",
  });
  logger.info("Seeded 2 prompts");
}

async function seedReminders(ownerId) {
  if (await Reminder.exists({ user: ownerId })) {
    logger.info("Reminders already present — skipping reminder seed");
    return;
  }
  const at = (dayOffset, hour) => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  await reminderService.create(ownerId, {
    title: "Renew car insurance", type: "DEADLINE", dueAt: at(5, 10),
  });
  await reminderService.create(ownerId, {
    title: "Water the plants", type: "RECURRING", dueAt: at(0, 8),
    recurrence: { freq: "weekly" },
  });
  await reminderService.create(ownerId, {
    title: "Reply to Jane", type: "FOLLOW_UP", dueAt: at(1, 9),
  });
  logger.info("Seeded 3 reminders");
}

async function seedContacts(ownerId) {
  if (await Contact.exists({ user: ownerId })) {
    logger.info("Contacts already present — skipping contact seed");
    return;
  }
  const day = (o) => {
    const d = new Date();
    d.setDate(d.getDate() - o);
    return d.toISOString();
  };
  const jane = await contactService.create(ownerId, {
    name: "Jane Rivera", company: "Northstar Labs", role: "Head of Product",
    email: "jane@northstar.io", tags: ["client", "product"],
  });
  const sam = await contactService.create(ownerId, {
    name: "Sam Okafor", company: "Freelance", role: "Designer", tags: ["design"],
  });
  await contactService.createInteraction(ownerId, {
    contact: jane.id, type: "CALL", date: day(6), purpose: "Kickoff call",
    outcome: "Agreed on scope", followUpDate: day(1),
  });
  await contactService.createInteraction(ownerId, {
    contact: jane.id, type: "MEETING", date: day(2), purpose: "Design review",
  });
  await contactService.createInteraction(ownerId, {
    contact: sam.id, type: "EMAIL", date: day(4), purpose: "Sent brief",
    followUpDate: day(-3),
  });
  logger.info("Seeded 2 contacts + 3 interactions");
}

async function seedBookmarks(ownerId) {
  if (await Bookmark.exists({ user: ownerId })) {
    logger.info("Bookmarks already present — skipping bookmark seed");
    return;
  }
  // Pre-fill title/favicon so the seed doesn't make live network calls.
  await Bookmark.create([
    {
      user: ownerId, url: "https://react.dev", title: "React", siteName: "react.dev",
      favicon: "https://react.dev/favicon.ico", folder: "Dev", tags: ["frontend", "docs"],
      description: "The library for web and native user interfaces.",
    },
    {
      user: ownerId, url: "https://news.ycombinator.com", title: "Hacker News",
      siteName: "news.ycombinator.com", folder: "Reading", tags: ["news"], favorite: true,
    },
    {
      user: ownerId, url: "https://www.mongodb.com/docs/", title: "MongoDB Documentation",
      siteName: "mongodb.com", folder: "Dev", tags: ["database", "docs"],
    },
  ]);
  logger.info("Seeded 3 sample bookmarks");
}

async function seedFinance(ownerId) {
  if (await Transaction.exists({ user: ownerId })) {
    logger.info("Transactions already present — skipping finance seed");
    return;
  }
  const cats = await categoryService.list(ownerId, { kind: "finance" });
  const byName = (n) => cats.find((c) => c.name === n)?._id;
  const day = (offset) => {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    return d.toISOString();
  };
  await financeService.createTransaction(ownerId, "income", {
    amount: 4200, source: "Acme Corp", category: byName("Salary"), date: day(6),
  });
  const expenses = [
    [82.4, "Whole Foods", "Groceries", 4],
    [15.99, "Netflix", "Subscriptions", 3],
    [1500, "Landlord", "Rent", 2],
    [46.2, "Shell", "Transport", 1],
    [63.5, "Local bistro", "Eating out", 1],
  ];
  for (const [amount, merchant, cat, offset] of expenses) {
    await financeService.createTransaction(ownerId, "expense", {
      amount, merchant, category: byName(cat), date: day(offset),
    });
  }
  await financeService.upsertBudget(ownerId, { category: byName("Groceries"), amount: 400, period: "monthly" });
  await financeService.upsertBudget(ownerId, { category: byName("Eating out"), amount: 150, period: "monthly" });
  await financeService.createRecurring(ownerId, {
    kind: "income", label: "Monthly salary", amount: 4200, category: byName("Salary"),
    frequency: "monthly", nextRunOn: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1),
  });
  logger.info("Seeded finance: 1 income, 5 expenses, 2 budgets, 1 recurring");
}

async function seedCalendar(ownerId) {
  if (await CalendarEvent.exists({ user: ownerId })) {
    logger.info("Calendar events already present — skipping calendar seed");
    return;
  }
  const soon = (dayOffset, hour, dur = 60) => {
    const s = new Date();
    s.setDate(s.getDate() + dayOffset);
    s.setHours(hour, 0, 0, 0);
    return { start: s.toISOString(), end: new Date(s.getTime() + dur * 60000).toISOString() };
  };
  await calendarService.create(ownerId, {
    title: "Daily standup",
    ...soon(1, 9, 15),
    color: "#4f8cff",
    recurrence: { freq: "daily", interval: 1 },
    reminders: [{ minutesBefore: 5, method: "inapp" }],
  });
  await calendarService.create(ownerId, {
    title: "Gym",
    ...soon(2, 18, 90),
    color: "#37c26b",
    recurrence: { freq: "weekly", interval: 1 },
  });
  await calendarService.create(ownerId, {
    title: "Project review",
    ...soon(3, 14, 60),
    color: "#e0a13a",
  });
  logger.info("Seeded 3 sample calendar events");
}

async function seedNotes(ownerId) {
  if (await Note.exists({ user: ownerId })) {
    logger.info("Notes already present — skipping note seed");
    return;
  }
  await noteService.create(ownerId, {
    title: "PersonalOS roadmap",
    folder: "Projects",
    tags: ["personalos", "planning"],
    body:
      "# PersonalOS\n\nBuilding my own operating system for life.\n\n" +
      "See [[Weekly review]] for the cadence, and my [[Reading list]].\n\n" +
      "## Principles\n\n- One coherent product\n- Own my data\n- AI assists, never decides",
  });
  await noteService.create(ownerId, {
    title: "Weekly review",
    folder: "Journal",
    tags: ["ritual"],
    body:
      "Every Sunday:\n\n1. Clear the inbox\n2. Review [[PersonalOS roadmap]]\n3. Plan three priorities\n\n> What got measured got done.",
  });
  await noteService.create(ownerId, {
    title: "Reading list",
    folder: "",
    tags: ["books"],
    body: "- *Thinking in Systems*\n- *The Pragmatic Programmer*\n- Referenced from [[PersonalOS roadmap]]",
  });
  logger.info("Seeded 3 linked sample notes");
}

const ymd = (offset) =>
  new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);

/**
 * Backfills a habit entry for a past date. `habitService.check()` only allows
 * today (real users can't retroactively edit their streak), so seed history
 * has to write the entry directly and let the streak cache recompute after.
 */
async function seedCheck(habit, date, value) {
  await HabitEntry.findOneAndUpdate(
    { habit: habit._id, date },
    { $set: { user: habit.user, value: value ?? (habit.frequency?.target || 1), completed: true, note: "" } },
    { upsert: true, setDefaultsOnInsert: true }
  );
  await habitService.recomputeStats(habit);
}

async function seedHabits(ownerId) {
  if (await Habit.exists({ user: ownerId })) {
    logger.info("Habits already present — skipping habit seed");
    return;
  }
  const meditate = await habitService.create(ownerId, {
    name: "Meditate",
    type: "habit",
    frequency: "daily",
    target: 1,
    goalType: "check",
    color: "#37c26b",
    category: ["Wellness"],
  });
  const read = await habitService.create(ownerId, {
    name: "Read 20 pages",
    type: "learning",
    frequency: "daily",
    target: 20,
    goalType: "topics",
    color: "#4f8cff",
    category: ["Learning"],
  });
  for (const off of [0, 1, 2, 3, 4, 6, 7]) {
    await seedCheck(meditate, ymd(off));
  }
  for (const off of [0, 2, 3, 5, 6]) {
    await seedCheck(read, ymd(off), 22);
  }
  logger.info("Seeded 2 sample habits with recent history");
}

async function main() {
  await connectDB();

  const owner = await User.findOne({ role: "owner" });
  if (!owner) {
    logger.error("No owner account — run `npm --prefix BE run create:owner` first.");
    process.exit(1);
  }

  for (const kind of CATEGORY_KIND) {
    await categoryService.ensureDefaults(owner.id, kind);
  }
  logger.info("Starter categories ensured for every kind");

  await activityService.record({
    user: owner.id,
    type: "account.created",
    title: "Welcome to PersonalOS",
    meta: { note: "seed" },
  });

  await notificationService.deliver({
    user: owner._id,
    channel: "inapp",
    title: "Welcome to PersonalOS",
    body: "Your personal operating system is ready. Start by adding a project or a habit.",
  });
  logger.info("Intro activity + notification created");

  await seedHabits(owner.id);
  await seedNotes(owner.id);
  await seedCalendar(owner.id);
  await seedFinance(owner.id);
  await seedBookmarks(owner.id);
  await seedContacts(owner.id);
  await seedReminders(owner.id);
  await seedPrompts(owner.id);

  await disconnectDB();
  process.exit(0);
}

main().catch((err) => {
  logger.error({ err }, "seedDev failed");
  process.exit(1);
});
