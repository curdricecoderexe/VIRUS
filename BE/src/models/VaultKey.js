"use strict";

const mongoose = require("mongoose");

const { Schema } = mongoose;

/**
 * Per-user envelope-key material for the password vault. One document per user.
 *
 * `wrappedDek` is the data-encryption key encrypted under a KEK derived from the
 * user's vault passphrase (scrypt + env pepper + `salt`). `check` is a short
 * constant encrypted with the DEK itself — decrypting it on unlock confirms the
 * passphrase without touching any real item.
 *
 * Nothing here is reversible without the passphrase. The whole document is
 * `select: false` and never serialised.
 */
const vaultKeySchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    // { ciphertext, iv, tag, salt } — from vaultCrypto.wrapDek()
    wrappedDek: { type: Schema.Types.Mixed, required: true, select: false },
    // { ciphertext, iv, tag } — vaultCrypto.encWith(dek, "personalos-vault")
    check: { type: Schema.Types.Mixed, required: true, select: false },
    passphraseUpdatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

vaultKeySchema.set("toJSON", {
  transform(_d, r) {
    return { initialized: true, passphraseUpdatedAt: r.passphraseUpdatedAt };
  },
});

module.exports = mongoose.model("VaultKey", vaultKeySchema);
