"use strict";

const mongoose = require("mongoose");
const { ACTIVITY_TYPES } = require("../constants");

const { Schema } = mongoose;

/**
 * Append-only feed of meaningful user actions. Written by services via
 * `activity.service.record()`; read by the activity timeline and analytics.
 */
const activityLogSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    entityType: { type: String },
    entityId: { type: Schema.Types.ObjectId },
    title: { type: String, default: "" },
    meta: { type: Schema.Types.Mixed, default: {} },
    at: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

activityLogSchema.index({ user: 1, at: -1 });
activityLogSchema.index({ user: 1, type: 1, at: -1 });
activityLogSchema.index({ user: 1, entityType: 1, entityId: 1 });

activityLogSchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("ActivityLog", activityLogSchema);
