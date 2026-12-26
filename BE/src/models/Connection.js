"use strict";

const mongoose = require("mongoose");
const { CONNECTION_STATUS } = require("../constants");

const { Schema } = mongoose;

/**
 * A chat-enabling link between two registered User accounts — distinct from
 * `Contact` (a freeform CRM record with no tie to a real account). `pairKey`
 * is the two user ids sorted and joined, so (A invites B) and (B invites A)
 * can never both create separate docs.
 */
const connectionSchema = new Schema(
  {
    requester: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    recipient: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    pairKey: { type: String, required: true, unique: true },
    status: { type: String, enum: CONNECTION_STATUS, default: "pending" },
  },
  { timestamps: true }
);

connectionSchema.index({ requester: 1, status: 1 });
connectionSchema.index({ recipient: 1, status: 1 });

connectionSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

/** Canonical, order-independent key for a pair of user ids. */
connectionSchema.statics.pairKeyFor = function pairKeyFor(a, b) {
  return [String(a), String(b)].sort().join(":");
};

module.exports = mongoose.model("Connection", connectionSchema);
