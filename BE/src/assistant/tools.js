"use strict";

/**
 * Tool catalogue for the chat assistant.
 *
 * Every tool goes through the same owner-scoped services the REST API uses, so
 * validation, activity logging and progress rollups all still fire. The vault
 * and auth/session modules are deliberately absent — the assistant cannot touch
 * them.
 *
 * Each tool: { name, description, input_schema (JSON Schema), run(input, ctx) }
 *   ctx = { userId, user }
 */

const taskService = require("../services/task.service");
const noteService = require("../services/note.service");
const reminderService = require("../services/reminder.service");
const calendarService = require("../services/calendar.service");
const financeService = require("../services/finance.service");
const projectService = require("../services/project.service");
const habitService = require("../services/habit.service");
const bookmarkService = require("../services/bookmark.service");
const contactService = require("../services/contact.service");
const searchService = require("../services/search.service");
const briefingService = require("../services/briefing.service");

const str = (extra = {}) => ({ type: "string", ...extra });
const num = (extra = {}) => ({ type: "number", ...extra });
const bool = () => ({ type: "boolean" });

function obj(properties, required = []) {
  return { type: "object", properties, required, additionalProperties: false };
}

/** Trim a Mongoose doc / lean row down to what the model needs to see. */
function slim(doc, fields) {
  const o = doc?.toJSON ? doc.toJSON() : doc || {};
  const out = {};
  for (const f of fields) if (o[f] !== undefined) out[f] = o[f];
  out.id = o.id || (o._id ? String(o._id) : undefined);
  return out;
}

const TOOLS = [
  // ── Discovery ─────────────────────────────────────────
  {
    name: "search",
    description:
      "Full-text search across projects, tasks, notes, files, bookmarks, contacts, calls, prompts and calendar events. Use this to find an item's id before updating or deleting it.",
    input_schema: obj({ query: str({ description: "What to look for" }) }, ["query"]),
    async run({ query }, ctx) {
      const res = await searchService.search(ctx.user, { q: query, limit: 6 });
      return res.groups.map((g) => ({
        type: g.type,
        items: g.items.map((i) => ({ id: i.id, title: i.title || i.name, subtitle: i.subtitle })),
      }));
    },
  },
  {
    name: "today_briefing",
    description: "Get today's focus: tasks due, overdue items, calendar events, pending reminders and habits.",
    input_schema: obj({}),
    async run(_input, ctx) {
      return briefingService.build(ctx.user);
    },
  },

  // ── Tasks ─────────────────────────────────────────────
  {
    name: "list_tasks",
    description: "List tasks. Filter by status (TODO/IN_PROGRESS/BLOCKED/DONE), priority, or due=overdue|today.",
    input_schema: obj({
      status: str({ enum: ["TODO", "IN_PROGRESS", "BLOCKED", "DONE"] }),
      priority: str({ enum: ["LOW", "MEDIUM", "HIGH", "URGENT"] }),
      due: str({ enum: ["overdue", "today"] }),
      q: str(),
    }),
    async run(input, ctx) {
      const { items } = await taskService.list(ctx.userId, { ...input, limit: 20 });
      return items.map((t) => slim(t, ["title", "status", "priority", "dueDate", "project"]));
    },
  },
  {
    name: "create_task",
    description: "Create a task. dueDate accepts natural ISO dates ('2026-09-15') or leave blank.",
    input_schema: obj(
      {
        title: str(),
        description: str(),
        priority: str({ enum: ["LOW", "MEDIUM", "HIGH", "URGENT"] }),
        dueDate: str({ description: "ISO date, optional" }),
        project: str({ description: "project id, optional" }),
      },
      ["title"]
    ),
    async run(input, ctx) {
      const t = await taskService.create(ctx.userId, clean(input));
      return slim(t, ["title", "status", "priority", "dueDate"]);
    },
  },
  {
    name: "update_task",
    description: "Update a task by id — change title, status, priority, dueDate or description.",
    input_schema: obj(
      {
        id: str(),
        title: str(),
        status: str({ enum: ["TODO", "IN_PROGRESS", "BLOCKED", "DONE"] }),
        priority: str({ enum: ["LOW", "MEDIUM", "HIGH", "URGENT"] }),
        dueDate: str(),
        description: str(),
      },
      ["id"]
    ),
    async run({ id, ...patch }, ctx) {
      const t = await taskService.update(ctx.userId, id, clean(patch));
      return slim(t, ["title", "status", "priority", "dueDate"]);
    },
  },
  {
    name: "complete_task",
    description: "Mark a task done by id.",
    input_schema: obj({ id: str() }, ["id"]),
    async run({ id }, ctx) {
      const t = await taskService.update(ctx.userId, id, { status: "DONE" });
      return slim(t, ["title", "status"]);
    },
  },
  {
    name: "delete_task",
    description: "Permanently delete a task by id.",
    input_schema: obj({ id: str() }, ["id"]),
    async run({ id }, ctx) {
      await taskService.remove(ctx.userId, id);
      return { deleted: id };
    },
  },

  // ── Notes ─────────────────────────────────────────────
  {
    name: "create_note",
    description: "Create a markdown note. Supports [[wiki-links]] in the body.",
    input_schema: obj({ title: str(), body: str(), folder: str(), tags: { type: "array", items: str() } }, ["title"]),
    async run(input, ctx) {
      const n = await noteService.create(ctx.userId, clean(input));
      return slim(n, ["title", "folder", "excerpt"]);
    },
  },
  {
    name: "list_notes",
    description: "List recent notes, optionally filtered by folder or a search term.",
    input_schema: obj({ folder: str(), q: str() }),
    async run(input, ctx) {
      const { items } = await noteService.list(ctx.userId, { ...input, limit: 15 });
      return items.map((n) => slim(n, ["title", "folder", "updatedAt"]));
    },
  },
  {
    name: "delete_note",
    description: "Permanently delete a note by id.",
    input_schema: obj({ id: str() }, ["id"]),
    async run({ id }, ctx) {
      await noteService.remove(ctx.userId, id);
      return { deleted: id };
    },
  },

  // ── Reminders ─────────────────────────────────────────
  {
    name: "create_reminder",
    description: "Set a reminder. dueAt is an ISO datetime. It notifies through the user's enabled channels.",
    input_schema: obj({ title: str(), dueAt: str(), notes: str() }, ["title", "dueAt"]),
    async run(input, ctx) {
      const r = await reminderService.create(ctx.userId, clean(input));
      return slim(r, ["title", "dueAt", "state"]);
    },
  },
  {
    name: "list_reminders",
    description: "List reminders. due=overdue|today|week|upcoming.",
    input_schema: obj({ due: str({ enum: ["overdue", "today", "week", "upcoming"] }) }),
    async run(input, ctx) {
      const { items } = await reminderService.list(ctx.userId, { ...input, limit: 20 });
      return items.map((r) => slim(r, ["title", "dueAt", "state", "type"]));
    },
  },
  {
    name: "complete_reminder",
    description: "Mark a reminder complete by id (recurring ones advance to the next occurrence).",
    input_schema: obj({ id: str() }, ["id"]),
    async run({ id }, ctx) {
      const r = await reminderService.complete(ctx.userId, id);
      return slim(r, ["title", "state", "dueAt"]);
    },
  },

  // ── Calendar ──────────────────────────────────────────
  {
    name: "list_agenda",
    description: "Upcoming calendar events for the next N days (default 7).",
    input_schema: obj({ days: num() }),
    async run({ days = 7 }, ctx) {
      const items = await calendarService.agenda(ctx.userId, { days, limit: 20 });
      return items.map((e) => ({ id: e.id, title: e.title, start: e.start, allDay: e.allDay }));
    },
  },
  {
    name: "create_event",
    description: "Add a calendar event. start/end are ISO datetimes; set allDay:true for a whole-day event (end optional).",
    input_schema: obj({ title: str(), start: str(), end: str(), allDay: bool(), location: str() }, ["title", "start"]),
    async run(input, ctx) {
      const data = clean(input);
      if (!data.end && !data.allDay) data.end = data.start;
      const e = await calendarService.create(ctx.userId, data);
      return slim(e, ["title", "start", "end", "allDay"]);
    },
  },

  // ── Finance ───────────────────────────────────────────
  {
    name: "add_transaction",
    description: "Record income or an expense. kind is 'income' or 'expense'. amount is a positive number.",
    input_schema: obj(
      {
        kind: str({ enum: ["income", "expense"] }),
        amount: num(),
        merchant: str({ description: "for expenses" }),
        source: str({ description: "for income" }),
        notes: str(),
        date: str({ description: "ISO date, optional" }),
      },
      ["kind", "amount"]
    ),
    async run({ kind, ...data }, ctx) {
      const tx = await financeService.createTransaction(ctx.userId, kind, clean(data));
      return slim(tx, ["amount", "kind", "merchant", "source", "date"]);
    },
  },
  {
    name: "finance_summary",
    description: "This month's income, expenses, net, and any over-budget categories.",
    input_schema: obj({}),
    async run(_input, ctx) {
      const s = await financeService.summary(ctx.userId, {});
      return {
        income: s.income,
        expense: s.expense,
        net: s.net,
        currency: s.currency,
        overBudget: s.budgets.filter((b) => b.pct > 100).map((b) => b.name),
      };
    },
  },

  // ── Projects ──────────────────────────────────────────
  {
    name: "list_projects",
    description: "List projects with their progress and status.",
    input_schema: obj({ status: str({ enum: ["PLANNED", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"] }) }),
    async run(input, ctx) {
      const { items } = await projectService.list(ctx.userId, { ...input, limit: 20 });
      return items.map((p) => slim(p, ["name", "status", "progress", "deadline"]));
    },
  },
  {
    name: "create_project",
    description: "Create a project.",
    input_schema: obj({ name: str(), description: str(), status: str({ enum: ["PLANNED", "ACTIVE", "ON_HOLD"] }) }, ["name"]),
    async run(input, ctx) {
      const p = await projectService.create(ctx.userId, clean(input));
      return slim(p, ["name", "status", "progress"]);
    },
  },

  // ── Habits ────────────────────────────────────────────
  {
    name: "list_habits",
    description: "List habits with current streaks.",
    input_schema: obj({}),
    async run(_input, ctx) {
      const s = await habitService.stats(ctx.userId);
      return { currentStreak: s.currentStreak, today: s.today, habitCount: s.habitCount };
    },
  },
  {
    name: "check_habit",
    description: "Mark a habit as done for today, by habit id.",
    input_schema: obj({ id: str() }, ["id"]),
    async run({ id }, ctx) {
      const h = await habitService.check(ctx.userId, id);
      return slim(h, ["name", "stats"]);
    },
  },

  // ── Bookmarks & contacts ──────────────────────────────
  {
    name: "add_bookmark",
    description: "Save a bookmark. The server fetches the title/description automatically.",
    input_schema: obj({ url: str(), notes: str(), tags: { type: "array", items: str() } }, ["url"]),
    async run(input, ctx) {
      const b = await bookmarkService.create(ctx.userId, clean(input));
      return slim(b, ["title", "url"]);
    },
  },
  {
    name: "log_call",
    description:
      "Log an interaction with a contact. Provide contactId (find it with search) OR a contactName to create/attach. type is CALL/MEETING/EMAIL/INTERVIEW/NETWORKING/OTHER.",
    input_schema: obj(
      {
        contactId: str(),
        contactName: str(),
        type: str({ enum: ["CALL", "MEETING", "EMAIL", "INTERVIEW", "NETWORKING", "OTHER"] }),
        purpose: str(),
        notes: str(),
        followUpDate: str(),
      },
      ["type"]
    ),
    async run(input, ctx) {
      let contactId = input.contactId;
      if (!contactId && input.contactName) {
        const c = await contactService.create(ctx.userId, { name: input.contactName });
        contactId = String(c._id || c.id);
      }
      if (!contactId) throw new Error("Provide contactId or contactName");
      const i = await contactService.createInteraction(ctx.userId, {
        contact: contactId,
        type: input.type,
        purpose: input.purpose,
        notes: input.notes,
        followUpDate: input.followUpDate || undefined,
      });
      return slim(i, ["type", "purpose", "date", "followUpDate"]);
    },
  },
];

/** Drop empty-string / null / undefined keys before handing to a service. */
function clean(o) {
  const out = {};
  for (const [k, v] of Object.entries(o || {})) {
    if (v === "" || v === null || v === undefined) continue;
    out[k] = v;
  }
  return out;
}

const BY_NAME = new Map(TOOLS.map((t) => [t.name, t]));

module.exports = { TOOLS, get: (name) => BY_NAME.get(name) };
