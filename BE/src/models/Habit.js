"use strict";

const mongoose = require("mongoose");
const { HABIT_FREQUENCY, HABIT_GOAL_TYPE, HABIT_TYPE } = require("../constants");

const { Schema } = mongoose;

/**
 * A recurring commitment the owner tracks day to day. Completion is recorded
 * per-date in `HabitEntry`; `stats` is a denormalised cache the streak engine
 * (`habit.service.recomputeStats`) rewrites on every check / uncheck.
 */
const habitSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    type: { type: String, enum: HABIT_TYPE, default: "habit" },
    category: [{ type: String, trim: true }], // free-form tags
    icon: { type: String, trim: true, default: "" },
    color: { type: String, default: "#4f8cff" },

    frequency: {
      type: { type: String, enum: HABIT_FREQUENCY, default: "daily" },
      target: { type: Number, min: 1, default: 1 }, // completions per period
      days: [{ type: Number, min: 0, max: 6 }], // optional weekday whitelist (0=Sun), weekly only
    },

    goalType: { type: String, enum: HABIT_GOAL_TYPE, default: "check" },

    active: { type: Boolean, default: true },
    archivedAt: { type: Date, default: null },
    order: { type: Number, default: 0 },

    stats: {
      currentStreak: { type: Number, default: 0 },
      longestStreak: { type: Number, default: 0 },
      lastCompletedOn: { type: String, default: null }, // YYYY-MM-DD
      totalCompletions: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

habitSchema.index({ user: 1, active: 1, order: 1 });
habitSchema.index({ name: "text", description: "text" });

habitSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Habit", habitSchema);
