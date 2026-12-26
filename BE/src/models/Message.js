"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

/**
 * A single end-to-end-encrypted chat message. The server only ever sees and
 * stores `ciphertext`/`nonce` — there is deliberately no plaintext field
 * anywhere on this model. Decryption happens client-side (see
 * FE/src/features/chat/crypto.js) via nacl.box, using the conversation's
 * other participant's public key + the reader's own private key.
 */
const messageSchema = new Schema(
  {
    conversation: { type: Schema.Types.ObjectId, ref: "Conversation", required: true, index: true },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    ciphertext: { type: String, required: true },
    nonce: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

messageSchema.index({ conversation: 1, createdAt: 1 });

messageSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Message", messageSchema);
