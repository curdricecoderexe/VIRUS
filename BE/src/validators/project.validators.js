"use strict";

const { z } = require("zod");
const { PROJECT_STATUS, PRIORITY } = require("../constants");
const { listQuery } = require("./common.validators");

const dateish = z.string().max(40).optional().or(z.literal("")).or(z.null());
const url = z.string().trim().max(500).optional().or(z.literal(""));

const create = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().max(10000).optional(),
  status: z.enum(PROJECT_STATUS).optional(),
  priority: z.enum(PRIORITY).optional(),
  startDate: dateish,
  endDate: dateish,
  deadline: dateish,
  technologies: z.array(z.string().trim().max(40)).max(50).optional(),
  repoUrl: url,
  deployUrl: url,
  images: z.array(z.string().trim().max(500)).max(20).optional(),
  notes: z.string().max(20000).optional(),
  featured: z.boolean().optional(),
  public: z.boolean().optional(),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
  order: z.number().int().optional(),
});

const update = create.partial();

const query = listQuery.extend({
  status: z.enum(PROJECT_STATUS).optional(),
  priority: z.enum(PRIORITY).optional(),
  featured: z.string().optional(),
  public: z.string().optional(),
  tech: z.string().optional(),
});

module.exports = { create, update, query };
