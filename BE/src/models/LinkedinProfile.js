"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

/** Manually-tracked LinkedIn presence — no API, no scraping. One per user. */
const linkedinProfileSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    headline: { type: String, default: "" },
    url: { type: String, default: "" },
    followers: { type: Number, default: 0 },
    connections: { type: Number, default: 0 },
    ssi: { type: Number, default: 0 }, // Social Selling Index (0–100)
    goals: { type: String, default: "" },
    snapshots: [
      {
        date: { type: Date, default: Date.now },
        followers: Number,
        connections: Number,
        ssi: Number,
      },
    ],
  },
  { timestamps: true }
);

linkedinProfileSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("LinkedinProfile", linkedinProfileSchema);
