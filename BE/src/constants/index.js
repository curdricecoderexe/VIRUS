"use strict";

/** Shared enums. Keep in sync with docs/DATABASE.md and the frontend. */

const ROLES = ["owner", "admin", "user"];

const PROJECT_STATUS = ["PLANNED", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"];
const PRIORITY = ["LOW", "MEDIUM", "HIGH", "URGENT"];
const TASK_STATUS = ["TODO", "IN_PROGRESS", "BLOCKED", "DONE"];

const HABIT_FREQUENCY = ["daily", "weekly", "monthly", "yearly"];
const HABIT_GOAL_TYPE = ["check", "count", "minutes", "topics"];
const HABIT_TYPE = ["habit", "learning"];

const CALENDAR_FREQ = ["none", "daily", "weekly", "monthly", "yearly"];
const TRANSACTION_KIND = ["income", "expense"];
const BUDGET_PERIOD = ["weekly", "monthly", "yearly"];
const RECURRENCE_FREQ = ["daily", "weekly", "monthly", "yearly"];
const CALENDAR_SOURCE = ["local", "google"];
const REMINDER_METHOD = ["inapp", "email", "browser"];

const INTERACTION_TYPE = [
  "CALL",
  "MEETING",
  "EMAIL",
  "INTERVIEW",
  "NETWORKING",
  "OTHER",
];

const REMINDER_TYPE = [
  "ONE_TIME",
  "RECURRING",
  "DEADLINE",
  "FOLLOW_UP",
  "HABIT",
];
const REMINDER_STATE = ["PENDING", "COMPLETED", "SNOOZED", "CANCELLED"];
const NOTIFICATION_CHANNELS = [
  "inapp",
  "email",
  "browser",
  "telegram",
  "whatsapp",
];

const CATEGORY_KIND = [
  "finance",
  "bookmark",
  "note",
  "prompt",
  "calendar",
  "vault",
  "generic",
];

const STORAGE_DRIVERS = ["local", "s3", "gcs"];
const INTEGRATION_PROVIDERS = ["gmail", "gcal", "github", "linkedin"];

const CONNECTION_STATUS = ["pending", "accepted", "declined", "blocked"];

const ACTIVITY_TYPES = [
  "account.created",
  "category.created",
  "profile.updated",
  "skill.added",
  "experience.added",
  "education.added",
  "achievement.added",
  "project.created",
  "project.updated",
  "project.completed",
  "task.created",
  "task.updated",
  "task.completed",
  "task.reopened",
  "milestone.created",
  "milestone.completed",
  "habit.created",
  "habit.completed",
  "note.created",
  "note.updated",
  "file.uploaded",
  "bookmark.added",
  "contact.added",
  "interaction.logged",
  "income.added",
  "expense.added",
  "budget.set",
  "calendarEvent.created",
  "calendarEvent.updated",
  "reminder.created",
  "reminder.completed",
  "prompt.created",
  "agent.executed",
  "integration.connected",
  "connection.requested",
  "connection.accepted",
  "meeting.created",
  "meeting.updated",
  "study.session",
  "study.task.done",
];

module.exports = {
  ROLES,
  PROJECT_STATUS,
  PRIORITY,
  TASK_STATUS,
  HABIT_FREQUENCY,
  HABIT_GOAL_TYPE,
  HABIT_TYPE,
  CALENDAR_FREQ,
  CALENDAR_SOURCE,
  REMINDER_METHOD,
  TRANSACTION_KIND,
  BUDGET_PERIOD,
  RECURRENCE_FREQ,
  INTERACTION_TYPE,
  REMINDER_TYPE,
  REMINDER_STATE,
  NOTIFICATION_CHANNELS,
  CATEGORY_KIND,
  STORAGE_DRIVERS,
  INTEGRATION_PROVIDERS,
  CONNECTION_STATUS,
  ACTIVITY_TYPES,
};
