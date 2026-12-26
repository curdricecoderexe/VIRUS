"use strict";

const { z } = require("zod");
const { listQuery, objectId } = require("./common.validators");

const variable = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().max(400).optional(),
  default: z.string().max(2000).optional(),
});

const create = z.object({
  title: z.string().trim().min(1).max(240),
  body: z.string().max(50000).optional(),
  category: objectId.nullish(),
  tags: z.array(z.string().trim().max(40)).max(40).optional(),
  variables: z.array(variable).max(30).optional(),
  model: z.string().max(60).optional(),
  notes: z.string().max(5000).optional(),
  favorite: z.boolean().optional(),
  archived: z.boolean().optional(),
});

const update = create.partial().extend({
  rating: z.coerce.number().min(0).max(5).optional(),
});

const saveVersion = z.object({ changelog: z.string().max(500).optional() });

const improve = z.object({
  body: z.string().max(50000).optional(),
  goal: z.string().max(500).optional(),
});

const query = listQuery.extend({
  tag: z.string().optional(),
  category: z.string().optional(),
  favorite: z.string().optional(),
  archived: z.string().optional(),
});

module.exports = { create, update, saveVersion, improve, query };
