"use strict";

const crypto = require("crypto");
const env = require("../config/env");

/**
 * Envelope encryption for the password vault.
 *
 *   passphrase ──scrypt(+pepper,salt)──▶ KEK ──AES-GCM──▶ wraps DEK
 *   DEK (random 32B) ──AES-GCM──▶ encrypts every item secret / note
 *
 * The passphrase and the derived KEK are NEVER stored. The DEK only ever exists
 * decrypted in process memory, held by `vaultSession` for a short TTL after an
 * explicit unlock. Rotating the passphrase re-wraps the DEK — item ciphertext is
 * untouched.
 */

const ALGO = "aes-256-gcm";
const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

/** Derive the key-encryption key from a passphrase + per-vault salt + env pepper. */
function deriveKek(passphrase, saltHex) {
  const salt = Buffer.from(saltHex, "hex");
  const material = `${passphrase}::${env.VAULT_PEPPER}`;
  return crypto.scryptSync(material, salt, 32, SCRYPT);
}

function newSalt() {
  return crypto.randomBytes(16).toString("hex");
}

/** Fresh 256-bit data-encryption key. */
function generateDek() {
  return crypto.randomBytes(32);
}

/** AES-256-GCM encrypt with a raw 32-byte key → `{ ciphertext, iv, tag }` (hex). */
function encWith(key, plaintext) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const enc = Buffer.concat([
    cipher.update(String(plaintext), "utf8"),
    cipher.final(),
  ]);
  return {
    ciphertext: enc.toString("hex"),
    iv: iv.toString("hex"),
    tag: cipher.getAuthTag().toString("hex"),
  };
}

/** Inverse of `encWith`. Throws on a wrong key / tampered payload (GCM tag). */
function decWith(key, payload) {
  const decipher = crypto.createDecipheriv(
    ALGO,
    key,
    Buffer.from(payload.iv, "hex")
  );
  decipher.setAuthTag(Buffer.from(payload.tag, "hex"));
  const dec = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, "hex")),
    decipher.final(),
  ]);
  return dec.toString("utf8");
}

/** Wrap the DEK under a passphrase. Returns everything needed to unwrap later. */
function wrapDek(dek, passphrase) {
  const salt = newSalt();
  const kek = deriveKek(passphrase, salt);
  const wrapped = encWith(kek, dek.toString("hex"));
  return { ...wrapped, salt };
}

/** Recover the DEK. Throws `ApiError`-free — caller maps failure to 401. */
function unwrapDek(wrapped, passphrase) {
  const kek = deriveKek(passphrase, wrapped.salt);
  const hex = decWith(kek, wrapped); // throws if passphrase wrong
  return Buffer.from(hex, "hex");
}

// ── Password tools ───────────────────────────────────────

const POOLS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.<>?",
};

/** Cryptographically-random password from the selected character pools. */
function generatePassword(opts = {}) {
  const {
    length = 20,
    lower = true,
    upper = true,
    digits = true,
    symbols = true,
  } = opts;
  const pool =
    (lower ? POOLS.lower : "") +
    (upper ? POOLS.upper : "") +
    (digits ? POOLS.digits : "") +
    (symbols ? POOLS.symbols : "");
  if (!pool) return "";
  const len = Math.min(128, Math.max(8, Number(length) || 20));
  const out = [];
  for (let i = 0; i < len; i += 1) {
    out.push(pool[crypto.randomInt(pool.length)]);
  }
  return out.join("");
}

/**
 * Rough password strength 0–4 (no zxcvbn dependency). Length dominates; variety,
 * obvious sequences and repetition adjust it.
 */
function strengthOf(password = "") {
  const pw = String(password);
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (pw.length >= 16) score += 1;

  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) =>
    r.test(pw)
  ).length;
  if (classes >= 3) score += 1;
  if (classes === 4 && pw.length >= 12) score += 1;

  if (/(.)\1{2,}/.test(pw)) score -= 1; // aaa
  if (/^(?:0123|1234|abcd|qwer|password|admin|letmein)/i.test(pw)) score -= 2;

  return Math.max(0, Math.min(4, score));
}

module.exports = {
  deriveKek,
  generateDek,
  encWith,
  decWith,
  wrapDek,
  unwrapDek,
  generatePassword,
  strengthOf,
};
