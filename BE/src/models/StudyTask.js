"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

/** A study to-do. `pomodorosDone` is bumped when a focus block finishes on it. */
const studyTaskSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    subject: { type: String, trim: true, default: "General" },
    topic: { type: Schema.Types.ObjectId, ref: "StudyTopic", default: null, index: true },
    estimatePomodoros: { type: Number, min: 0, max: 50, default: 1 },
    pomodorosDone: { type: Number, min: 0, default: 0 },
    done: { type: Boolean, default: false },
    doneAt: { type: Date, default: null },
  },
  { timestamps: true }
);

studyTaskSchema.index({ user: 1, done: 1, createdAt: -1 });

studyTaskSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("StudyTask", studyTaskSchema);
