"use strict";

const { z } = require("zod");
const { SEARCHABLE_TYPES } = require("../services/search.service");

const query = z.object({
  q: z.string().trim().max(120).optional().default(""),
  types: z
    .string()
    .optional()
    .transform((s) =>
      s
        ? s
            .split(",")
            .map((x) => x.trim())
            .filter((x) => SEARCHABLE_TYPES.includes(x))
        : undefined
    ),
  limit: z.coerce.number().int().min(1).max(20).optional().default(8),
});

module.exports = { query };
