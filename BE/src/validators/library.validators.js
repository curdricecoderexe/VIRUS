"use strict";

const { z } = require("zod");
const { listQuery } = require("./common.validators");
const { LIBRARY_KINDS, LIBRARY_STATUS, VISIBILITY } = require("../models/LibraryItem");

const date = z.coerce.date().nullish();
const create = z.object({
  kind: z.enum(LIBRARY_KINDS),
  title: z.string().trim().min(1).max(300),
  creator: z.string().trim().max(200).optional(),
  year: z.coerce.number().int().min(0).max(3000).nullish(),
  cover: z.string().trim().max(2000).optional(),
  status: z.enum(LIBRARY_STATUS).optional(),
  rating: z.coerce.number().min(0).max(5).optional(),
  progress: z.coerce.number().min(0).max(1e6).optional(),
  total: z.coerce.number().min(0).max(1e6).optional(),
  unit: z.string().trim().max(30).optional(),
  startedAt: date,
  finishedAt: date,
  review: z.string().max(5000).optional(),
  tags: z.array(z.string().trim().max(40)).max(30).optional(),
  favorite: z.boolean().optional(),
  visibility: z.enum(VISIBILITY).optional(),
});
const update = create.partial();
const query = listQuery.extend({
  kind: z.string().optional(),
  status: z.string().optional(),
  favorite: z.string().optional(),
  visibility: z.string().optional(),
  tag: z.string().optional(),
});
const feedQuery = z.object({
  kind: z.enum(LIBRARY_KINDS).optional(),
  q: z.string().max(120).optional(),
  scope: z.enum(["all", "connections"]).optional(),
  limit: z.coerce.number().int().min(1).max(60).optional(),
});
module.exports = { create, update, query, feedQuery };
