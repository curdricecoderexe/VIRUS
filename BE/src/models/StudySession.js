"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

/**
 * One finished study sitting. Durations are seconds of *actual* time — the
 * timer only counts while running, so pauses never inflate focus time.
 */
const studySessionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    subject: { type: String, trim: true, default: "General" },
    topic: { type: String, trim: true, default: "" }, // free-text label (or the node path)
    topicRef: { type: Schema.Types.ObjectId, ref: "StudyTopic", default: null, index: true },
    mode: { type: String, enum: ["pomodoro", "stopwatch"], default: "pomodoro" },

    startedAt: { type: Date, required: true },
    endedAt: { type: Date, required: true },
    focusSeconds: { type: Number, min: 0, default: 0 },
    breakSeconds: { type: Number, min: 0, default: 0 },
    pomodoros: { type: Number, min: 0, default: 0 },
    interruptions: { type: Number, min: 0, default: 0 }, // pauses during focus

    focusRating: { type: Number, min: 1, max: 5 },
    notes: { type: String, default: "" },
    tasksCompleted: [
      {
        _id: false,
        task: { type: Schema.Types.ObjectId, ref: "StudyTask" },
        title: { type: String, trim: true },
      },
    ],
  },
  { timestamps: true }
);

studySessionSchema.index({ user: 1, startedAt: -1 });

studySessionSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("StudySession", studySessionSchema);
