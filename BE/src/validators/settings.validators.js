"use strict";

const { z } = require("zod");

const profile = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  avatarUrl: z.string().trim().max(500).optional().or(z.literal("")),
  handle: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{3,30}$/i, "3–30 letters, digits or hyphens")
    .optional()
    .or(z.literal("")),
  social: z
    .array(z.object({ label: z.string().max(40), url: z.string().url().max(300) }))
    .max(10)
    .optional(),
});

const appearance = z.object({
  theme: z.enum(["dark", "light", "system"]).optional(),
  timezone: z.string().max(60).optional(),
  weekStart: z.coerce.number().int().min(0).max(6).optional(),
});

const notifications = z.object({
  inapp: z.boolean().optional(),
  email: z.boolean().optional(),
  browser: z.boolean().optional(),
  remindersLeadMinutes: z.coerce.number().int().min(0).max(1440).optional(),
});

const ai = z.object({
  financeAccess: z.boolean().optional(),
  defaultModel: z.string().max(60).optional(),
  provider: z.enum(["", "anthropic", "openai", "gemini"]).optional(),
  model: z.string().trim().max(80).optional(),
  apiKey: z.string().max(400).optional(), // "" clears, absent leaves untouched
});

module.exports = { profile, appearance, notifications, ai };
