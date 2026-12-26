"use strict";

const mongoose = require("mongoose");
const { ALL: ALL_PERMS } = require("../agents/permissions");

const { Schema } = mongoose;

/** Per-user configuration for one agent. Uniq `{ user, key }`. */
const agentSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    key: { type: String, required: true },
    enabled: { type: Boolean, default: false },
    permissions: [{ type: String, enum: ALL_PERMS }],
    config: {
      model: { type: String, default: "" },
      temperature: { type: Number, min: 0, max: 1, default: 0.3 },
      extraInstructions: { type: String, default: "" },
    },
    lastRunAt: { type: Date, default: null },
  },
  { timestamps: true }
);

agentSchema.index({ user: 1, key: 1 }, { unique: true });

agentSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Agent", agentSchema);
