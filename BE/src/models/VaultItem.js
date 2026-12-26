"use strict";

const mongoose = require("mongoose");

const { Schema } = mongoose;

const blob = { type: Schema.Types.Mixed, select: false }; // { ciphertext, iv, tag }

/**
 * A single vault entry. Only the metadata (name, website, username, tags) is
 * queryable; the password and free-form notes are AES-256-GCM blobs encrypted
 * under the per-user DEK and marked `select: false`.
 *
 * Deliberately outside the reach of: pino logs (redaction), global search,
 * every AI agent (FORBIDDEN_MODULES), and the data export unless an explicit
 * encrypted-export flag is passed.
 */
const vaultItemSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    website: { type: String, trim: true, default: "", maxlength: 300 },
    username: { type: String, trim: true, default: "", maxlength: 200 },
    category: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    tags: { type: [String], default: [] },
    favorite: { type: Boolean, default: false },

    secret: blob, // the password
    notesEnc: blob, // optional notes

    strength: { type: Number, min: 0, max: 4, default: 0 },
    lastRotatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

vaultItemSchema.index({ user: 1, favorite: -1, name: 1 });

vaultItemSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    delete r.secret;
    delete r.notesEnc;
    return r;
  },
});

module.exports = mongoose.model("VaultItem", vaultItemSchema);
