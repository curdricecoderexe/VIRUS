"use strict";

const { z } = require("zod");
const { listQuery, objectId } = require("./common.validators");
const { PLACE_KINDS, PLACE_STATUS } = require("../models/Place");

const date = z.coerce.date().nullish();
const create = z.object({
  kind: z.enum(PLACE_KINDS),
  title: z.string().trim().min(1).max(300),
  city: z.string().trim().max(120).optional(),
  country: z.string().trim().max(120).optional(),
  address: z.string().trim().max(400).optional(),
  mapsUrl: z.string().trim().max(2000).optional(),
  cover: z.string().trim().max(2000).optional(),
  status: z.enum(PLACE_STATUS).optional(),
  startDate: date,
  endDate: date,
  visitedAt: date,
  budget: z.coerce.number().min(0).max(1e9).optional(),
  spent: z.coerce.number().min(0).max(1e9).optional(),
  rating: z.coerce.number().min(0).max(5).optional(),
  cuisine: z.string().trim().max(120).optional(),
  mustTry: z.string().trim().max(300).optional(),
  notes: z.string().max(5000).optional(),
  tags: z.array(z.string().trim().max(40)).max(30).optional(),
  checklist: z.array(z.object({ _id: objectId.optional(), text: z.string().trim().min(1).max(200), done: z.boolean().optional() })).max(100).optional(),
  favorite: z.boolean().optional(),
  visibility: z.enum(["private", "connections", "public"]).optional(),
});
const update = create.partial();
const query = listQuery.extend({
  kind: z.string().optional(),
  status: z.string().optional(),
  favorite: z.string().optional(),
  visibility: z.string().optional(),
  city: z.string().optional(),
  tag: z.string().optional(),
});
const feedQuery = z.object({
  kind: z.enum(PLACE_KINDS).optional(),
  q: z.string().max(120).optional(),
  scope: z.enum(["all", "connections"]).optional(),
  limit: z.coerce.number().int().min(1).max(60).optional(),
});
const checkParams = z.object({ id: objectId, itemId: objectId });
module.exports = { create, update, query, feedQuery, checkParams };
