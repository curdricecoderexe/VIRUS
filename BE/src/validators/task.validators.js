"use strict";

const { z } = require("zod");
const { TASK_STATUS, PRIORITY } = require("../constants");
const { listQuery, objectId } = require("./common.validators");

const dateish = z.string().max(40).optional().or(z.literal("")).or(z.null());

const create = z.object({
  title: z.string().trim().min(1).max(240),
  description: z.string().max(20000).optional(),
  project: objectId.optional().or(z.literal("")).or(z.null()),
  status: z.enum(TASK_STATUS).optional(),
  priority: z.enum(PRIORITY).optional(),
  dueDate: dateish,
  estimatedMinutes: z.coerce.number().int().min(0).max(100000).optional(),
  actualMinutes: z.coerce.number().int().min(0).max(100000).optional(),
  tags: z.array(z.string().trim().max(40)).max(30).optional(),
});

const update = create.partial();

const move = z.object({
  status: z.enum(TASK_STATUS).optional(),
  order: z.coerce.number().int().min(0),
});

const time = z.object({
  minutes: z.coerce.number().int(),
});

const query = listQuery.extend({
  status: z.enum(TASK_STATUS).optional(),
  priority: z.enum(PRIORITY).optional(),
  project: z.string().optional(),
  tag: z.string().optional(),
  standalone: z.string().optional(),
  due: z.enum(["overdue", "today"]).optional(),
});

module.exports = { create, update, move, time, query };
