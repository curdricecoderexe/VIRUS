"use strict";

const mongoose = require("mongoose");
const {
  REMINDER_TYPE,
  REMINDER_STATE,
  NOTIFICATION_CHANNELS,
  CALENDAR_FREQ,
} = require("../constants");

const { Schema } = mongoose;

const reminderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    notes: { type: String, default: "" },
    type: { type: String, enum: REMINDER_TYPE, default: "ONE_TIME" },

    dueAt: { type: Date, required: true, index: true },
    recurrence: {
      freq: { type: String, enum: CALENDAR_FREQ, default: "none" },
      interval: { type: Number, min: 1, default: 1 },
    },

    state: { type: String, enum: REMINDER_STATE, default: "PENDING" },
    snoozedUntil: { type: Date, default: null },
    completedAt: { type: Date, default: null },

    channels: {
      type: [{ type: String, enum: NOTIFICATION_CHANNELS }],
      default: ["inapp"],
    },
    relatedType: { type: String, default: "" },
    relatedId: { type: Schema.Types.ObjectId, default: null },

    lastNotifiedAt: { type: Date, default: null }, // in-app delivery dedup
  },
  { timestamps: true }
);

reminderSchema.index({ user: 1, state: 1, dueAt: 1 });

reminderSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Reminder", reminderSchema);
