"use strict";

const { z } = require("zod");
const { objectId, listQuery } = require("./common.validators");

const dateish = z.union([z.string(), z.date()]);

const participant = z.object({
  name: z.string().trim().max(160).optional().or(z.literal("")),
  email: z.string().trim().max(200).optional().or(z.literal("")),
  contact: objectId.nullish(),
});

const meetingCreate = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  notes: z.string().max(5000).optional(),
  scheduledAt: dateish,
  durationMinutes: z.coerce.number().int().min(5).max(480).optional(),
  participants: z.array(participant).max(50).optional(),
});

const meetingUpdate = meetingCreate.partial();

const meetingQuery = listQuery.extend({});

module.exports = { meetingCreate, meetingUpdate, meetingQuery };
