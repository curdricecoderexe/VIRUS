"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

const promptSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, default: "" }, // the working copy; snapshots live in PromptVersion
    category: { type: Schema.Types.ObjectId, ref: "Category" },
    tags: [{ type: String, trim: true }],
    variables: [
      {
        name: { type: String, required: true, trim: true },
        description: { type: String, default: "" },
        default: { type: String, default: "" },
      },
    ],
    model: { type: String, default: "" },
    currentVersion: { type: Number, default: 1 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    notes: { type: String, default: "" },
    favorite: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

promptSchema.index({ user: 1, archived: 1 });
promptSchema.index({ user: 1, tags: 1 });
promptSchema.index({ title: "text", body: "text" });

promptSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Prompt", promptSchema);
