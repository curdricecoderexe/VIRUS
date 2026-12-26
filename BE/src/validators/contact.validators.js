"use strict";

const { z } = require("zod");
const { INTERACTION_TYPE } = require("../constants");
const { listQuery, objectId } = require("./common.validators");

const dateish = z.union([z.string(), z.date()]);

const contactCreate = z.object({
  name: z.string().trim().min(1).max(160),
  company: z.string().trim().max(160).optional(),
  role: z.string().trim().max(160).optional(),
  email: z.string().trim().max(200).optional().or(z.literal("")),
  phone: z.string().trim().max(60).optional().or(z.literal("")),
  linkedinUrl: z.string().trim().max(500).optional().or(z.literal("")),
  tags: z.array(z.string().trim().max(40)).max(40).optional(),
  notes: z.string().max(5000).optional(),
});
const contactUpdate = contactCreate.partial();

const contactQuery = listQuery.extend({ tag: z.string().optional() });

const interactionCreate = z.object({
  contact: objectId,
  type: z.enum(INTERACTION_TYPE).optional(),
  date: dateish.optional(),
  purpose: z.string().max(2000).optional(),
  notes: z.string().max(10000).optional(),
  outcome: z.string().max(2000).optional(),
  followUpDate: dateish.nullish(),
  followUpDone: z.boolean().optional(),
  project: objectId.nullish(),
});
const interactionUpdate = interactionCreate.partial().extend({ contact: objectId.optional() });

const interactionQuery = listQuery.extend({
  contact: z.string().optional(),
  type: z.enum(INTERACTION_TYPE).optional(),
  from: dateish.optional(),
  to: dateish.optional(),
  followUp: z.enum(["due", "open"]).optional(),
});

module.exports = {
  contactCreate,
  contactUpdate,
  contactQuery,
  interactionCreate,
  interactionUpdate,
  interactionQuery,
};
