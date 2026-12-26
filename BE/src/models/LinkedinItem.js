"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

/** A content idea or a post draft in the LinkedIn tracker. */
const linkedinItemSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: ["idea", "draft"], required: true },
    title: { type: String, default: "" },
    body: { type: String, default: "" },
    hook: { type: String, default: "" },
    notes: { type: String, default: "" },
    tags: [{ type: String, trim: true }],
    status: {
      type: String,
      enum: ["idea", "drafting", "draft", "scheduled", "published", "archived"],
      default: "idea",
    },
    scheduledFor: { type: Date, default: null },
    publishedAt: { type: Date, default: null },
    idea: { type: Schema.Types.ObjectId, ref: "LinkedinItem", default: null },
  },
  { timestamps: true }
);

linkedinItemSchema.index({ user: 1, kind: 1, createdAt: -1 });

linkedinItemSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("LinkedinItem", linkedinItemSchema);
