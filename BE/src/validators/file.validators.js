"use strict";

const { z } = require("zod");
const { listQuery, objectId } = require("./common.validators");

/** Multipart text fields arrive as strings; tags may be comma-separated or repeated. */
const tagsField = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => {
    if (v == null) return undefined;
    const arr = Array.isArray(v) ? v : String(v).split(",");
    return arr.map((s) => s.trim()).filter(Boolean).slice(0, 40);
  });

const uploadMeta = z.object({
  name: z.string().trim().max(200).optional(),
  folder: z.string().trim().max(80).optional(),
  tags: tagsField,
  // multipart sends "true"/"false" strings
  public: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .optional()
    .transform((v) => v === true || v === "true"),
});

const update = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  folder: z.string().trim().max(80).optional().or(z.literal("")),
  tags: z.array(z.string().trim().max(40)).max(40).optional(),
  archived: z.boolean().optional(),
  linkedProjects: z.array(objectId).max(50).optional(),
  linkedNotes: z.array(objectId).max(50).optional(),
});

const archive = z.object({ archived: z.boolean().optional() });

const query = listQuery.extend({
  folder: z.string().optional(),
  tag: z.string().optional(),
  archived: z.string().optional(),
});

module.exports = { uploadMeta, update, archive, query };
