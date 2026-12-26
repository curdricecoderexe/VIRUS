"use strict";

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { ROLES } = require("../constants");

const { Schema } = mongoose;

const socialSchema = new Schema(
  { label: String, url: String },
  { _id: false }
);

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ROLES, default: "user" },
    avatarUrl: { type: String, default: "" },

    // Portfolio handle for the public route: /api/portfolio/public/:handle
    handle: { type: String, unique: true, sparse: true, lowercase: true, trim: true },

    status: { type: String, enum: ["active", "disabled"], default: "active" },
    lastLoginAt: { type: Date },

    mfa: {
      enabled: { type: Boolean, default: false },
      secret: { type: String, select: false }, // encrypted TOTP secret
      backupCodes: { type: [String], select: false, default: [] },
    },

    recovery: {
      tokenHash: { type: String, select: false },
      expiresAt: { type: Date, select: false },
    },

    preferences: {
      theme: { type: String, enum: ["dark", "light", "system"], default: "dark" },
      timezone: { type: String, default: "UTC" },
      weekStart: { type: Number, min: 0, max: 6, default: 1 }, // Monday
      dashboardLayout: {
        type: [
          new Schema(
            {
              key: String,
              visible: { type: Boolean, default: true },
              order: Number,
              span: { type: Number, default: 1 },
            },
            { _id: false }
          ),
        ],
        default: [],
      },
      notifications: {
        type: new Schema(
          {
            inapp: { type: Boolean, default: true },
            email: { type: Boolean, default: false },
            browser: { type: Boolean, default: false },
            remindersLeadMinutes: { type: Number, default: 30 },
          },
          { _id: false }
        ),
        default: () => ({}),
      },
    },

    aiSettings: {
      // Finance data is opt-in for AI agents; everything sensitive stays off.
      financeAccess: { type: Boolean, default: false },
      defaultModel: { type: String, default: "" },
      // "" → fall back to AI_PROVIDER / AI_MODEL from the environment.
      provider: { type: String, enum: ["", "anthropic", "openai", "gemini"], default: "" },
      model: { type: String, default: "" },
    },

    // The user's own LLM API key — AES-256-GCM blob { ciphertext, iv, tag, salt }.
    // Top-level (not under aiSettings) to avoid a Mongoose nested-Mixed path
    // collision. `select: false`, stripped from every response.
    aiApiKeyEnc: { type: Schema.Types.Mixed, select: false, default: null },

    social: { type: [socialSchema], default: [] },

    // Base64 nacl.box (Curve25519) public key for E2E-encrypted chat — public
    // by design (that's the point), so no select:false. Generated client-side
    // and uploaded once per account via PATCH /users/me/chat-key; the private
    // key never leaves the browser.
    chatPublicKey: { type: String, default: "" },
  },
  { timestamps: true }
);

// ── Password helpers ─────────────────────────────────────
userSchema.methods.setPassword = async function setPassword(plain) {
  this.passwordHash = await bcrypt.hash(plain, 12);
};

userSchema.methods.verifyPassword = function verifyPassword(plain) {
  if (!this.passwordHash) return Promise.resolve(false);
  return bcrypt.compare(plain, this.passwordHash);
};

// ── Serialisation: never leak secrets ────────────────────
userSchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret) {
    delete ret.passwordHash;
    delete ret.mfa?.secret;
    delete ret.mfa?.backupCodes;
    delete ret.recovery;
    delete ret.aiApiKeyEnc;
    delete ret.__v;
    ret.id = ret._id;
    delete ret._id;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
