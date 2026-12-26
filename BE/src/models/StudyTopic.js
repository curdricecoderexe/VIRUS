"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

/**
 * Syllabus tree node. Roots (parent: null) are subjects, e.g. "DSA";
 * children are topics / subtopics at any depth. Tasks and sessions point at
 * a node; the tree endpoint rolls their time and counts up to every ancestor.
 */
const studyTopicSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    parent: { type: Schema.Types.ObjectId, ref: "StudyTopic", default: null },
    targetMinutes: { type: Number, min: 0, max: 100000, default: 0 }, // planned study time for this node itself
    done: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

studyTopicSchema.index({ user: 1, parent: 1, order: 1 });

studyTopicSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("StudyTopic", studyTopicSchema);
