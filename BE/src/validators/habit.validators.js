"use strict";

const { z } = require("zod");
const { HABIT_FREQUENCY, HABIT_GOAL_TYPE, HABIT_TYPE } = require("../constants");
const { listQuery } = require("./common.validators");

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);

const create = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000).optional(),
  type: z.enum(HABIT_TYPE).optional(),
  category: z.array(z.string().trim().min(1).max(30)).max(12).optional(),
  icon: z.string().trim().max(16).optional().or(z.literal("")),
  color: hex.optional(),
  frequency: z.enum(HABIT_FREQUENCY).optional(),
  target: z.coerce.number().int().min(1).max(100).optional(),
  days: z.array(z.coerce.number().int().min(0).max(6)).max(7).optional(),
  goalType: z.enum(HABIT_GOAL_TYPE).optional(),
  active: z.boolean().optional(),
});

const update = create.partial().extend({
  archived: z.boolean().optional(),
});

const check = z.object({
  date: ymd.optional(),
  value: z.coerce.number().min(0).max(100000).optional(),
  completed: z.boolean().optional(),
  note: z.string().max(500).optional(),
});

const uncheckQuery = z.object({ date: ymd.optional() });

const heatmapQuery = z.object({ from: ymd.optional(), to: ymd.optional() });

const query = listQuery.extend({
  active: z.string().optional(),
  category: z.string().optional(),
});

module.exports = { create, update, check, uncheckQuery, heatmapQuery, query };
