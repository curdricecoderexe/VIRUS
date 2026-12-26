"use strict";

const { z } = require("zod");
const {
  REMINDER_TYPE,
  NOTIFICATION_CHANNELS,
  CALENDAR_FREQ,
} = require("../constants");
const { listQuery } = require("./common.validators");

const dateish = z.union([z.string(), z.date()]);

const create = z.object({
  title: z.string().trim().min(1).max(240),
  notes: z.string().max(5000).optional(),
  type: z.enum(REMINDER_TYPE).optional(),
  dueAt: dateish,
  recurrence: z
    .object({
      freq: z.enum(CALENDAR_FREQ).optional(),
      interval: z.coerce.number().int().min(1).max(365).optional(),
    })
    .optional(),
  channels: z.array(z.enum(NOTIFICATION_CHANNELS)).min(1).max(5).optional(),
  relatedType: z.string().max(40).optional(),
  relatedId: z.string().regex(/^[a-f\d]{24}$/i).optional().or(z.literal("")),
});

const update = create.partial();

const snooze = z.object({
  minutes: z.coerce.number().int().min(1).max(100000).optional(),
  until: dateish.optional(),
});

const query = listQuery.extend({
  state: z.string().optional(),
  type: z.enum(REMINDER_TYPE).optional(),
  due: z.enum(["overdue", "today", "week", "upcoming"]).optional(),
});

module.exports = { create, update, snooze, query };
