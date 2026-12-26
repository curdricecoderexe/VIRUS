"use strict";

const { z } = require("zod");
const { CATEGORY_KIND } = require("../constants");

const create = z.object({
  name: z.string().trim().min(1).max(60),
  kind: z.enum(CATEGORY_KIND),
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i, "Use a hex colour like #4f8cff")
    .optional(),
  icon: z.string().max(40).optional(),
});

const update = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
  icon: z.string().max(40).optional(),
  archived: z.boolean().optional(),
});

const listQuery = z.object({
  kind: z.enum(CATEGORY_KIND).optional(),
  includeArchived: z
    .string()
    .optional()
    .transform((v) => v === "true"),
});

module.exports = { create, update, listQuery };
