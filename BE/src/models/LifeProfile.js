"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

const LIFE_AREAS = ["home", "body", "mind", "money", "work", "love", "family", "fun"];

const ratingsShape = Object.fromEntries(
  LIFE_AREAS.map((a) => [a, { type: Number, min: 0, max: 10, default: null }])
);

/** One per owner: vision, life-wheel history, yearly goals and the vision board. */
const lifeProfileSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    vision: { type: String, default: "I deserve to enjoy the life I am building.", maxlength: 300 },
    visionHighlight: { type: String, default: "enjoy", maxlength: 40 },
    waterGoal: { type: Number, min: 1, max: 30, default: 8 },
    sleepGoalMinutes: { type: Number, min: 60, max: 16 * 60, default: 480 },
    focusGoalMinutes: { type: Number, min: 0, max: 16 * 60, default: 60 },

    wheel: [
      {
        date: { type: String, required: true }, // YYYY-MM-DD
        ratings: ratingsShape,
      },
    ],

    goals: [
      {
        year: { type: Number, required: true },
        title: { type: String, required: true, trim: true, maxlength: 140 },
        area: { type: String, enum: [...LIFE_AREAS, ""], default: "" },
        progress: { type: Number, min: 0, max: 100, default: 0 },
        done: { type: Boolean, default: false },
      },
    ],

    board: [
      {
        url: { type: String, required: true, maxlength: 500 },
        caption: { type: String, default: "", maxlength: 120 },
        year: { type: Number },
      },
    ],
  },
  { timestamps: true }
);

lifeProfileSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("LifeProfile", lifeProfileSchema);
module.exports.LIFE_AREAS = LIFE_AREAS;
