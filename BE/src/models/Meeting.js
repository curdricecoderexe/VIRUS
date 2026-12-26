"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

const participantSchema = new Schema(
  {
    name: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    contact: { type: Schema.Types.ObjectId, ref: "Contact", default: null },
  },
  { _id: false }
);

/**
 * A scheduled meeting with an auto-generated video call room. Participants
 * are freeform (name/email, optionally linked to an existing Contact) —
 * deliberately NOT tied to registered User accounts, which is a separate
 * concern handled by Connection/Conversation for the encrypted-chat feature.
 * Anyone with the room link can join, same as sharing a Google Meet link.
 */
const meetingSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    notes: { type: String, default: "" },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, min: 5, max: 480, default: 30 },
    roomSlug: { type: String, required: true, unique: true },
    participants: { type: [participantSchema], default: [] },
    calendarEvent: { type: Schema.Types.ObjectId, ref: "CalendarEvent", default: null },
  },
  { timestamps: true }
);

meetingSchema.index({ user: 1, scheduledAt: 1 });
meetingSchema.index({ title: "text", notes: "text" });

meetingSchema.virtual("joinUrl").get(function joinUrl() {
  // In-app WebRTC room; origin comes from CLIENT_ORIGIN (first entry).
  const origin = (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",")[0].trim();
  return `${origin}/meet/${this.roomSlug}`;
});

meetingSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Meeting", meetingSchema);
