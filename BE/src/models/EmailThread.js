"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

const emailThreadSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    provider: { type: String, default: "gmail" },
    externalId: { type: String, required: true },
    subject: { type: String, default: "" },
    from: { type: String, default: "" },
    snippet: { type: String, default: "" },
    date: { type: Date, default: Date.now, index: true },
    unread: { type: Boolean, default: false },
    important: { type: Boolean, default: false },
    followUp: { type: Boolean, default: false },
    messageCount: { type: Number, default: 1 },
    labels: [{ type: String }],
    summary: { type: String, default: "" },
    extractedTasks: [{ type: Schema.Types.ObjectId, ref: "Task" }],
  },
  { timestamps: true }
);

emailThreadSchema.index({ user: 1, externalId: 1 }, { unique: true });
emailThreadSchema.index({ user: 1, date: -1 });

emailThreadSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("EmailThread", emailThreadSchema);
