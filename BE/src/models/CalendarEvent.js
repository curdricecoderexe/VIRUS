"use strict";

const mongoose = require("mongoose");
const {
  CALENDAR_FREQ,
  CALENDAR_SOURCE,
  REMINDER_METHOD,
} = require("../constants");

const { Schema } = mongoose;

/**
 * A calendar event. A recurring event is stored once as the "master" (with
 * `recurrence.freq !== "none"`); occurrences are expanded on read. Editing or
 * deleting a single occurrence is handled with `exdates` (skip) + optional
 * override events (`recurrenceParent` + `originalStart`).
 */
const eventSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    location: { type: String, default: "" },
    color: { type: String, default: "#4f8cff" },

    // Populated when this event was created for a Meeting (see Meeting.js) —
    // a joinable video-call link, e.g. https://meet.jit.si/<roomSlug>.
    conferenceUrl: { type: String, default: "" },

    start: { type: Date, required: true },
    end: { type: Date, required: true },
    allDay: { type: Boolean, default: false },

    category: { type: Schema.Types.ObjectId, ref: "Category" },
    project: { type: Schema.Types.ObjectId, ref: "Project" },

    recurrence: {
      freq: { type: String, enum: CALENDAR_FREQ, default: "none" },
      interval: { type: Number, min: 1, default: 1 },
      until: { type: Date, default: null },
      count: { type: Number, min: 1, default: null },
      byWeekday: [{ type: Number, min: 0, max: 6 }], // weekly: 0=Sun
    },
    exdates: [{ type: Date }], // occurrence start times to skip
    recurrenceParent: { type: Schema.Types.ObjectId, ref: "CalendarEvent", default: null },
    originalStart: { type: Date, default: null }, // for an override: which occurrence it replaces

    rrule: { type: String, default: "" }, // reserved — populated by the Google import seam
    reminders: [
      {
        minutesBefore: { type: Number, min: 0, default: 10 },
        method: { type: String, enum: REMINDER_METHOD, default: "inapp" },
      },
    ],

    source: { type: String, enum: CALENDAR_SOURCE, default: "local" },
    externalId: { type: String, default: "" },
  },
  { timestamps: true }
);

eventSchema.index({ user: 1, start: 1 });
eventSchema.index({ user: 1, recurrenceParent: 1 });
eventSchema.index({ title: "text", description: "text" });

eventSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("CalendarEvent", eventSchema);
