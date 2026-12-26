"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

/** A 1:1 encrypted-chat thread between exactly two registered users. */
const conversationSchema = new Schema(
  {
    participants: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
      required: true,
      validate: {
        validator: (v) => Array.isArray(v) && v.length === 2,
        message: "A conversation has exactly two participants",
      },
    },
    pairKey: { type: String, required: true, unique: true },
    lastMessageAt: { type: Date, default: null },
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1 });

conversationSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

conversationSchema.statics.pairKeyFor = function pairKeyFor(a, b) {
  return [String(a), String(b)].sort().join(":");
};

module.exports = mongoose.model("Conversation", conversationSchema);
