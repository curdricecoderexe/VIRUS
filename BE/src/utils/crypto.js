"use strict";

const crypto = require("crypto");
const env = require("../config/env");

/**
 * Small symmetric-crypto toolkit used for data that must be recoverable
 * (MFA secrets, integration tokens) — NOT for passwords (bcrypt) and NOT for
 * the password vault (which derives its key from a separate passphrase).
 *
 * AES-256-GCM. Keys are derived from an env secret via scrypt so the raw
 * env string never has to be exactly 32 bytes.
 */

const ALGO = "aes-256-gcm";

function deriveKey(secret, salt) {
  return crypto.scryptSync(secret, salt, 32);
}

/**
 * @param {string} plaintext
 * @param {string} [secret] defaults to INTEGRATION_KEY
 * @returns {{ ciphertext: string, iv: string, tag: string, salt: string }} all hex
 */
function encrypt(plaintext, secret = env.INTEGRATION_KEY) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = deriveKey(secret, salt);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const enc = Buffer.concat([cipher.update(String(plaintext), "utf8"), cipher.final()]);
  return {
    ciphertext: enc.toString("hex"),
    iv: iv.toString("hex"),
    tag: cipher.getAuthTag().toString("hex"),
    salt: salt.toString("hex"),
  };
}

/**
 * @param {{ ciphertext: string, iv: string, tag: string, salt: string }} payload
 * @param {string} [secret]
 * @returns {string} plaintext
 */
function decrypt(payload, secret = env.INTEGRATION_KEY) {
  const key = deriveKey(secret, Buffer.from(payload.salt, "hex"));
  const decipher = crypto.createDecipheriv(ALGO, key, Buffer.from(payload.iv, "hex"));
  decipher.setAuthTag(Buffer.from(payload.tag, "hex"));
  const dec = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, "hex")),
    decipher.final(),
  ]);
  return dec.toString("utf8");
}

/** URL-safe random token (for password-recovery links, etc.). */
function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("base64url");
}

/** SHA-256 hex digest — for storing a non-reversible fingerprint of a token. */
function sha256(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

/** Constant-time string comparison. */
function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

module.exports = { encrypt, decrypt, randomToken, sha256, safeEqual };
