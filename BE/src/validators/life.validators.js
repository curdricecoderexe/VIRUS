"use strict";

const { z } = require("zod");
const { objectId } = require("./common.validators");
const { LIFE_AREAS } = require("../models/LifeProfile");

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
const tz = z
  .string()
  .max(64)
  .refine((v) => {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: v });
      return true;
    } catch {
      return false;
    }
  }, "Unknown time zone");

// Board images: an http(s) URL or this API's own public-file path.
const imageUrl = z
  .string()
  .trim()
  .max(500)
  .regex(/^(https?:\/\/|\/api\/files\/public\/)[^\s<>"']+$/, "Must be an http(s) URL or an uploaded image");

const dateParam = z.object({ date: ymd });

const todayQuery = z.object({ date: ymd.optional(), tz: tz.optional() });
const rangeQuery = z.object({ from: ymd, to: ymd }).refine((v) => v.from <= v.to, {
  message: "from must be on or before to",
  path: ["from"],
});
const overviewQuery = z.object({ year: z.coerce.number().int().min(2000).max(2100).optional(), tz: tz.optional() });

const dayUpdate = z
  .object({
    mood: z.number().int().min(1).max(5).nullable(),
    energy: z.number().int().min(0).max(100).nullable(),
    water: z.number().int().min(0).max(30),
    sleepMinutes: z.number().int().min(0).max(24 * 60).nullable(),
    walked: z.boolean(),
    breathMinutes: z.number().int().min(0).max(24 * 60),
    addBreathMinutes: z.number().int().min(1).max(120),
    top3: z
      .array(z.object({ text: z.string().trim().max(200), done: z.boolean().optional() }))
      .max(3),
    goodThings: z.array(z.string().trim().max(300)).max(3),
    onMind: z.string().max(5000),
  })
  .partial()
  .strict();

const ratings = z
  .object(Object.fromEntries(LIFE_AREAS.map((a) => [a, z.number().int().min(0).max(10).nullable().optional()])))
  .strict();

const wheelCreate = z.object({ date: ymd.optional(), ratings });

const goal = z.object({
  year: z.number().int().min(2000).max(2100),
  title: z.string().trim().min(1).max(140),
  area: z.enum([...LIFE_AREAS, ""]).optional(),
  progress: z.number().int().min(0).max(100).optional(),
  done: z.boolean().optional(),
});

const profileUpdate = z
  .object({
    vision: z.string().trim().max(300),
    visionHighlight: z.string().trim().max(40),
    waterGoal: z.number().int().min(1).max(30),
    sleepGoalMinutes: z.number().int().min(60).max(16 * 60),
    focusGoalMinutes: z.number().int().min(0).max(16 * 60),
    goals: z.array(goal.extend({ id: objectId.optional() })).max(30),
    board: z
      .array(z.object({ url: imageUrl, caption: z.string().trim().max(120).optional(), year: z.number().int().optional() }))
      .max(40),
  })
  .partial()
  .strict();

module.exports = {
  dateParam,
  todayQuery,
  rangeQuery,
  overviewQuery,
  dayUpdate,
  wheelCreate,
  profileUpdate,
};
