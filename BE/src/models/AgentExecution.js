"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

const agentExecutionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    agent: { type: Schema.Types.ObjectId, ref: "Agent", index: true },
    key: { type: String, required: true },
    status: { type: String, enum: ["running", "succeeded", "failed"], default: "running" },
    input: { type: String, default: "" }, // redacted
    output: { type: String, default: "" }, // redacted
    toolsUsed: [{ type: String }],
    permissionsUsed: [{ type: String }],
    tokens: {
      prompt: { type: Number, default: 0 },
      completion: { type: Number, default: 0 },
    },
    provider: { type: String, default: "" },
    error: { type: String, default: "" },
    durationMs: { type: Number, default: 0 },
    startedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

agentExecutionSchema.index({ user: 1, key: 1, startedAt: -1 });
// Executions are a rolling audit log — keep 90 days.
agentExecutionSchema.index({ startedAt: 1 }, { expireAfterSeconds: 7776000 });

agentExecutionSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("AgentExecution", agentExecutionSchema);
