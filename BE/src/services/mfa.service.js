"use strict";

const crypto = require("crypto");
const { Secret, TOTP } = require("otpauth");
const QRCode = require("qrcode");
const bcrypt = require("bcryptjs");
const { encrypt, decrypt } = require("../utils/crypto");
const env = require("../config/env");

const ISSUER = "PersonalOS";

function buildTotp(secretBase32, label) {
  return new TOTP({
    issuer: ISSUER,
    label: label || "account",
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: Secret.fromBase32(secretBase32),
  });
}

/** Create a new (not-yet-enabled) TOTP secret + provisioning URI + QR data URL. */
async function generateSecret(user) {
  const secret = new Secret({ size: 20 }).base32;
  const totp = buildTotp(secret, user.email);
  const otpauthUrl = totp.toString();
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 220 });
  return { secret, otpauthUrl, qrDataUrl };
}

/** Verify a 6-digit code against a base32 secret (±1 step tolerance). */
function verifyCode(secretBase32, code, label) {
  if (!secretBase32 || !code) return false;
  const totp = buildTotp(secretBase32, label);
  return totp.validate({ token: String(code).replace(/\s/g, ""), window: 1 }) !== null;
}

/** Encrypt a base32 secret for storage on the User doc. */
function sealSecret(secretBase32) {
  return JSON.stringify(encrypt(secretBase32, env.VAULT_PEPPER));
}
function openSecret(sealed) {
  if (!sealed) return null;
  return decrypt(JSON.parse(sealed), env.VAULT_PEPPER);
}

/** Generate N single-use backup codes; store only their hashes. */
async function generateBackupCodes(n = 8) {
  const plain = Array.from({ length: n }, () =>
    crypto.randomBytes(5).toString("hex").replace(/(.{5})(.{5})/, "$1-$2")
  );
  const hashes = await Promise.all(plain.map((c) => bcrypt.hash(c, 10)));
  return { plain, hashes };
}

async function consumeBackupCode(hashes = [], code) {
  for (let i = 0; i < hashes.length; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    if (await bcrypt.compare(String(code).trim(), hashes[i])) {
      return i; // caller removes hashes[i]
    }
  }
  return -1;
}

module.exports = {
  generateSecret,
  verifyCode,
  sealSecret,
  openSecret,
  generateBackupCodes,
  consumeBackupCode,
};
