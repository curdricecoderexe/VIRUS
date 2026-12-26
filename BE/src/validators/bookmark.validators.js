"use strict";

const { z } = require("zod");
const { listQuery, objectId } = require("./common.validators");

const url = z.string().trim().url().max(2000);

const create = z.object({
  url,
  title: z.string().trim().max(300).optional(),
  description: z.string().max(5000).optional(),
  notes: z.string().max(5000).optional(),
  category: objectId.nullish(),
  folder: z.string().trim().max(80).optional().or(z.literal("")),
  tags: z.array(z.string().trim().max(40)).max(40).optional(),
  favorite: z.boolean().optional(),
  archived: z.boolean().optional(),
});

const update = create.partial().extend({ url: url.optional() });

const query = listQuery.extend({
  folder: z.string().optional(),
  tag: z.string().optional(),
  favorite: z.string().optional(),
  archived: z.string().optional(),
});

module.exports = { create, update, query };
