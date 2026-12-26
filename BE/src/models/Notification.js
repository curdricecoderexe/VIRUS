"use strict";

const mongoose = require("mongoose");
const { NOTIFICATION_CHANNELS } = require("../constants");

const { Schema } = mongoose;

/**
 * Outbound / in-app notifications. The `inapp` channel is the notification
 * centre; other channels (email, telegram, …) are delivered by providers
 * registered in phase 16.
 */
const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    body: { type: String, default: "" },
    channel: { type: String, enum: NOTIFICATION_CHANNELS, default: "inapp" },
    status: {
      type: String,
      enum: ["queued", "sent", "failed", "read"],
      default: "queued",
    },
    relatedType: { type: String },
    relatedId: { type: Schema.Types.ObjectId },
    sendAt: { type: Date, default: Date.now, index: true },
    sentAt: { type: Date },
    readAt: { type: Date },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, channel: 1, status: 1, sendAt: -1 });

notificationSchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Notification", notificationSchema);
