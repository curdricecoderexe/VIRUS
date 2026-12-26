"use strict";

const { z } = require("zod");
const { CALENDAR_FREQ, REMINDER_METHOD } = require("../constants");
const { objectId } = require("./common.validators");

const dateish = z.union([z.string(), z.date()]);
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);

const recurrence = z
  .object({
    freq: z.enum(CALENDAR_FREQ).optional(),
    interval: z.coerce.number().int().min(1).max(365).optional(),
    until: dateish.nullish(),
    count: z.coerce.number().int().min(1).max(1000).nullish(),
    byWeekday: z.array(z.coerce.number().int().min(0).max(6)).max(7).optional(),
  })
  .optional();

const reminder = z.object({
  minutesBefore: z.coerce.number().int().min(0).max(40320),
  method: z.enum(REMINDER_METHOD).optional(),
});

const create = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(10000).optional(),
  location: z.string().max(200).optional(),
  color: hex.optional(),
  start: dateish,
  end: dateish,
  allDay: z.boolean().optional(),
  category: objectId.nullish(),
  project: objectId.nullish(),
  recurrence,
  reminders: z.array(reminder).max(10).optional(),
});

const update = create.partial().extend({
  occurrenceStart: dateish.optional(),
});

const listQuery = z.object({
  from: dateish,
  to: dateish,
  view: z.enum(["month", "week", "day", "agenda"]).optional(),
});

const agendaQuery = z.object({
  days: z.coerce.number().int().min(1).max(90).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const scopeQuery = z.object({
  scope: z.enum(["this", "future", "all"]).optional(),
  occurrenceStart: dateish.optional(),
});

module.exports = { create, update, listQuery, agendaQuery, scopeQuery };
