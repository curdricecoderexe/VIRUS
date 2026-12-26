"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

/**
 * One owner-local calendar day of the "Today" planner: check-in, water, sleep,
 * the day's top three and the evening journal. `date` is a `YYYY-MM-DD` string.
 */
const dayLogSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true },

    mood: { type: Number, min: 1, max: 5, default: null }, // 1 rough … 5 great
    energy: { type: Number, min: 0, max: 100, default: null },
    water: { type: Number, min: 0, max: 30, default: 0 }, // glasses
    sleepMinutes: { type: Number, min: 0, max: 24 * 60, default: null },
    walked: { type: Boolean, default: false },
    breathMinutes: { type: Number, min: 0, default: 0 },

    top3: [
      {
        text: { type: String, trim: true, maxlength: 200 },
        done: { type: Boolean, default: false },
      },
    ],
    goodThings: [{ type: String, trim: true, maxlength: 300 }],
    onMind: { type: String, default: "", maxlength: 5000 },

    score: { type: Number, min: 0, max: 100, default: 0 }, // cached on every write
  },
  { timestamps: true }
);

dayLogSchema.index({ user: 1, date: 1 }, { unique: true });

dayLogSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("DayLog", dayLogSchema);
