"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

const promptVersionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    prompt: { type: Schema.Types.ObjectId, ref: "Prompt", required: true, index: true },
    version: { type: Number, required: true },
    body: { type: String, default: "" },
    variables: { type: Array, default: [] },
    changelog: { type: String, default: "" },
    createdBy: { type: String, default: "owner" }, // owner | agent
  },
  { timestamps: true }
);

promptVersionSchema.index({ prompt: 1, version: 1 }, { unique: true });

promptVersionSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("PromptVersion", promptVersionSchema);
