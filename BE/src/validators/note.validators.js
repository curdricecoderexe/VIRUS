"use strict";

const { z } = require("zod");
const { listQuery, objectId } = require("./common.validators");

const create = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().max(200000).optional(),
  folder: z.string().trim().max(80).optional().or(z.literal("")),
  tags: z.array(z.string().trim().max(40)).max(40).optional(),
  favorite: z.boolean().optional(),
  archived: z.boolean().optional(),
  projects: z.array(objectId).max(50).optional(),
});

const update = create.partial();

const query = listQuery.extend({
  folder: z.string().optional(),
  tag: z.string().optional(),
  favorite: z.string().optional(),
  archived: z.string().optional(),
});

const ask = z.object({
  q: z.string().trim().min(3).max(500),
});

module.exports = { create, update, query, ask };
