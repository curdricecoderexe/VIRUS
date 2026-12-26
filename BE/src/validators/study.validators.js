"use strict";

const { z } = require("zod");
const { listQuery, objectId } = require("./common.validators");

const subject = z.string().trim().min(1).max(60);
const DAY = 24 * 3600;

const sessionCreate = z
  .object({
    subject: subject.optional(),
    topic: z.string().trim().max(160).optional(),
    mode: z.enum(["pomodoro", "stopwatch"]).optional(),
    topicRef: objectId.nullable().optional(),
    startedAt: z.coerce.date(),
    endedAt: z.coerce.date(),
    focusSeconds: z.number().int().min(0).max(DAY),
    breakSeconds: z.number().int().min(0).max(DAY).optional(),
    pomodoros: z.number().int().min(0).max(200).optional(),
    interruptions: z.number().int().min(0).max(1000).optional(),
    focusRating: z.number().int().min(1).max(5).optional(),
    notes: z.string().max(4000).optional(),
    tasksCompleted: z
      .array(z.object({ task: objectId.optional(), title: z.string().trim().max(200) }))
      .max(100)
      .optional(),
  })
  .refine((v) => v.endedAt >= v.startedAt, { message: "endedAt must be after startedAt", path: ["endedAt"] })
  .refine((v) => v.focusSeconds <= (v.endedAt - v.startedAt) / 1000 + 5, {
    message: "focusSeconds exceeds the session's wall-clock length",
    path: ["focusSeconds"],
  });

const sessionUpdate = z.object({
  subject: subject.optional(),
  topic: z.string().trim().max(160).optional(),
  focusRating: z.number().int().min(1).max(5).optional(),
  notes: z.string().max(4000).optional(),
});

const taskCreate = z.object({
  title: z.string().trim().min(1).max(200),
  subject: subject.optional(),
  topic: objectId.nullable().optional(),
  estimatePomodoros: z.number().int().min(0).max(50).optional(),
});

const taskUpdate = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  subject: subject.optional(),
  topic: objectId.nullable().optional(),
  estimatePomodoros: z.number().int().min(0).max(50).optional(),
  done: z.boolean().optional(),
});

const topicCreate = z.object({
  name: z.string().trim().min(1).max(120),
  parent: objectId.nullable().optional(),
  targetMinutes: z.number().int().min(0).max(100000).optional(),
  notes: z.string().max(2000).optional(),
});

const topicUpdate = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  parent: objectId.nullable().optional(),
  targetMinutes: z.number().int().min(0).max(100000).optional(),
  done: z.boolean().optional(),
  order: z.number().int().min(0).max(100000).optional(),
  notes: z.string().max(2000).optional(),
});

/** Nested template import: [{ name, targetMinutes?, children?: [...] }] */
const templateNode = z.lazy(() =>
  z.object({
    name: z.string().trim().min(1).max(120),
    targetMinutes: z.number().int().min(0).max(100000).optional(),
    children: z.array(templateNode).max(60).optional(),
  })
);
const topicImport = z.object({
  parent: objectId.nullable().optional(),
  nodes: z.array(templateNode).min(1).max(60),
});

const sessionQuery = listQuery.extend({ subject: z.string().max(60).optional() });
const taskQuery = listQuery.extend({ done: z.enum(["true", "false"]).optional() });

const analyticsQuery = z.object({
  days: z.coerce.number().int().min(7).max(365).optional(),
  tz: z.string().max(64).optional(),
});

module.exports = {
  sessionCreate,
  sessionUpdate,
  taskCreate,
  taskUpdate,
  topicCreate,
  topicUpdate,
  topicImport,
  sessionQuery,
  taskQuery,
  analyticsQuery,
};
