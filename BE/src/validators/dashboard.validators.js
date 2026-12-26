"use strict";

const { z } = require("zod");
const { WIDGET_KEYS } = require("../services/dashboard.service");

const widget = z.object({
  key: z.enum(WIDGET_KEYS),
  visible: z.boolean().optional(),
  order: z.number().int().optional(),
  span: z.union([z.literal(1), z.literal(2)]).optional(),
});

const saveLayout = z.object({
  layout: z.array(widget).min(1).max(WIDGET_KEYS.length),
});

const query = z.object({
  widgets: z
    .string()
    .optional()
    .transform((s) => (s ? s.split(",").map((x) => x.trim()).filter(Boolean) : undefined)),
});

module.exports = { saveLayout, query };
