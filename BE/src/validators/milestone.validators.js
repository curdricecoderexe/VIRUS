"use strict";

const { z } = require("zod");

const dateish = z.string().max(40).optional().or(z.literal("")).or(z.null());

const create = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  dueDate: dateish,
  order: z.number().int().optional(),
});

const update = create.partial().extend({
  completed: z.boolean().optional(),
});

module.exports = { create, update };
