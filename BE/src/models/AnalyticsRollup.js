"use strict";

const mongoose = require("mongoose");

const { Schema } = mongoose;

/**
 * Pre-aggregated metric buckets, computed by `analytics.service` (phase 18) and
 * refreshed on a TTL. Keeps the analytics dashboard fast without re-scanning
 * every source collection on each request.
 */
const analyticsRollupSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    metric: { type: String, required: true }, // e.g. "tasks.completed", "finance.expense"
    grain: { type: String, enum: ["day", "week", "month", "year"], required: true },
    bucket: { type: Date, required: true }, // start of the period
    value: { type: Number, default: 0 },
    breakdown: { type: Schema.Types.Mixed, default: {} },
    computedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

analyticsRollupSchema.index(
  { user: 1, metric: 1, grain: 1, bucket: 1 },
  { unique: true }
);
// Auto-expire stale rollups after 7 days so they get recomputed.
analyticsRollupSchema.index({ computedAt: 1 }, { expireAfterSeconds: 604800 });

module.exports = mongoose.model("AnalyticsRollup", analyticsRollupSchema);
