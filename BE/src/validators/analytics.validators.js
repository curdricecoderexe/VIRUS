"use strict";

const { z } = require("zod");

const grain = z.enum(["day", "week", "month", "year"]).optional();
const dateish = z.union([z.string(), z.date()]).optional();

const overview = z.object({ grain });
const seriesQuery = z.object({ grain, from: dateish, to: dateish });
const metricParam = z.object({ metric: z.string().min(1).max(60) });
const heatmapParam = z.object({ kind: z.enum(["activity", "tasks", "habits"]) });

module.exports = { overview, seriesQuery, metricParam, heatmapParam };
