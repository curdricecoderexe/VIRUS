"use strict";

const mongoose = require("mongoose");

const { Schema } = mongoose;

const socialSchema = new Schema(
  { label: { type: String, trim: true }, url: { type: String, trim: true } },
  { _id: false }
);

/**
 * One profile per user. `published` is the master switch for the public
 * portfolio; `visibility.*` decides which sections appear on it; individual
 * Skill/Experience/… docs carry their own `public` flag for per-item control.
 */
const profileSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    displayName: { type: String, trim: true, default: "" },
    headline: { type: String, trim: true, default: "" },
    bio: { type: String, default: "" },
    avatarUrl: { type: String, default: "" },
    location: { type: String, trim: true, default: "" },
    publicEmail: { type: String, trim: true, default: "" },
    website: { type: String, trim: true, default: "" },
    socials: { type: [socialSchema], default: [] },
    resumeUrl: { type: String, default: "" },

    published: { type: Boolean, default: false },
    // Activity recap section on the public portfolio (opt-in, owner picks what shows).
    recap: {
      enabled: { type: Boolean, default: false },
      title: { type: String, trim: true, default: "What I've been up to" },
      subtitle: { type: String, trim: true, default: "" },
      periods: { type: [String], default: ["week", "month", "year"] },
      metrics: { type: [String], default: ["studyMinutes", "tasksDone", "booksFinished", "placesVisited"] },
      style: { type: String, enum: ["cards", "bars", "minimal"], default: "cards" },
      tz: { type: String, default: "UTC" },
    },
    visibility: {
      bio: { type: Boolean, default: true },
      location: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
      website: { type: Boolean, default: true },
      socials: { type: Boolean, default: true },
      resume: { type: Boolean, default: false },
      skills: { type: Boolean, default: true },
      experience: { type: Boolean, default: true },
      education: { type: Boolean, default: true },
      projects: { type: Boolean, default: true },
      achievements: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

profileSchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Profile", profileSchema);
