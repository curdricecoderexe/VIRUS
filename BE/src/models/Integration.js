"use strict";

const mongoose = require("mongoose");
const { INTEGRATION_PROVIDERS } = require("../constants");

const { Schema } = mongoose;

/**
 * A connected external account. Tokens are stored as an opaque encrypted blob
 * (`utils/crypto` AES-256-GCM) — never in plaintext, never logged, and stripped
 * from every API response.
 */
const integrationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    provider: { type: String, enum: INTEGRATION_PROVIDERS, required: true },
    status: {
      type: String,
      enum: ["connected", "expired", "revoked", "error"],
      default: "connected",
    },
    account: {
      email: { type: String, default: "" },
      username: { type: String, default: "" },
      name: { type: String, default: "" },
    },
    // { ciphertext, iv, tag, salt, expiresAt? } — shape from crypto.encrypt()
    secret: { type: Schema.Types.Mixed, default: null, select: false },
    scopes: [{ type: String }],
    lastSyncAt: { type: Date, default: null },
    lastSyncSummary: { type: Schema.Types.Mixed, default: {} },
    syncCursor: { type: String, default: "" },
    error: { type: String, default: "" },
  },
  { timestamps: true }
);

integrationSchema.index({ user: 1, provider: 1 }, { unique: true });

integrationSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    delete r.secret;
    return r;
  },
});

module.exports = mongoose.model("Integration", integrationSchema);
