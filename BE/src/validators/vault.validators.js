"use strict";

const { z } = require("zod");
const { listQuery, objectId } = require("./common.validators");

const passphrase = z.string().min(8, "At least 8 characters").max(200);

const setup = z.object({ passphrase });
const unlock = z.object({ passphrase: z.string().min(1).max(200) });
const changePassphrase = z.object({
  currentPassphrase: z.string().min(1).max(200),
  newPassphrase: passphrase,
});

const item = z.object({
  name: z.string().trim().min(1).max(200),
  website: z.string().trim().max(300).optional().or(z.literal("")),
  username: z.string().trim().max(200).optional().or(z.literal("")),
  category: objectId.nullish(),
  tags: z.array(z.string().trim().max(40)).max(30).optional(),
  favorite: z.boolean().optional(),
  password: z.string().max(2000).optional(),
  notes: z.string().max(10000).optional(),
});

const create = item;
const update = item.partial();

const query = listQuery.extend({
  favorite: z.string().optional(),
  tag: z.string().optional(),
});

const generate = z.object({
  length: z.coerce.number().int().min(8).max(128).optional(),
  lower: z.boolean().optional(),
  upper: z.boolean().optional(),
  digits: z.boolean().optional(),
  symbols: z.boolean().optional(),
});

const strength = z.object({ password: z.string().max(2000) });

module.exports = {
  setup,
  unlock,
  changePassphrase,
  create,
  update,
  query,
  generate,
  strength,
};
