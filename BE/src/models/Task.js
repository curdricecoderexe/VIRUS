"use strict";

const mongoose = require("mongoose");
const { TASK_STATUS, PRIORITY } = require("../constants");

const { Schema } = mongoose;

const taskSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    project: { type: Schema.Types.ObjectId, ref: "Project", default: null, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    status: { type: String, enum: TASK_STATUS, default: "TODO" },
    priority: { type: String, enum: PRIORITY, default: "MEDIUM" },
    dueDate: { type: Date },
    estimatedMinutes: { type: Number, min: 0, default: 0 },
    actualMinutes: { type: Number, min: 0, default: 0 },
    tags: [{ type: String, trim: true }],
    order: { type: Number, default: 0 }, // rank within its kanban column
    completedAt: { type: Date },
  },
  { timestamps: true }
);

taskSchema.index({ user: 1, status: 1, dueDate: 1 });
taskSchema.index({ project: 1, status: 1, order: 1 });
taskSchema.index({ title: "text", description: "text" });

taskSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Task", taskSchema);
