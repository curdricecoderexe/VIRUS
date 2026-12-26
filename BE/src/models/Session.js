"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

/**
 * One row per active refresh-token family. The current valid refresh token is
 * identified by `jti`; on every refresh we rotate `jti`. If a refresh token
 * presents a `jti` that doesn't match (i.e. a retired/stolen token is replayed)
 * the whole family is revoked.
 */
const sessionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    family: { type: String, required: true, index: true }, // stable across rotations
    jti: { type: String, required: true, unique: true }, // current refresh token id
    userAgent: { type: String, default: "" },
    ip: { type: String, default: "" },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    lastUsedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Auto-purge expired sessions.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

sessionSchema.methods.isActive = function isActive() {
  return !this.revokedAt && this.expiresAt > new Date();
};

module.exports = mongoose.model("Session", sessionSchema);
