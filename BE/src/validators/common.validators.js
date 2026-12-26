"use strict";

const { z } = require("zod");

/** Reusable list-query schema — page / limit / sort / order / q. */
const listQuery = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sort: z.string().max(40).optional(),
  order: z.enum(["asc", "desc"]).optional(),
  q: z.string().max(120).optional(),
});

const objectId = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid id");

const idParam = z.object({ id: objectId });

module.exports = { listQuery, objectId, idParam };
