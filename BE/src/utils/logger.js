"use strict";

const pino = require("pino");

const isProd = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

/**
 * Central logger. Redaction paths ensure credentials, tokens and vault
 * material never reach the logs regardless of what a caller passes in.
 */
const logger = pino({
  level: isTest ? "silent" : process.env.LOG_LEVEL || (isProd ? "info" : "debug"),
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.headers['x-csrf-token']",
      "res.headers['set-cookie']",
      "req.body.password",
      "req.body.currentPassword",
      "req.body.newPassword",
      "req.body.passphrase",
      "req.body.currentPassphrase",
      "req.body.newPassphrase",
      "req.body.code",
      "req.body.token",
      "*.password",
      "*.currentPassword",
      "*.newPassword",
      "*.passwordHash",
      "*.token",
      "*.accessToken",
      "*.refreshToken",
      "*.apiKey",
      "*.apiKeyEnc",
      "*.aiApiKeyEnc",
      "*.AI_API_KEY",
      "*.secret",
      "*.wrappedDek",
      "*.dek",
      "*.check",
      "*.ciphertext",
      "*.tag",
      "*.iv",
      "*.passphrase",
      "*.currentPassphrase",
      "*.newPassphrase",
      "*.backupCodes",
      "*.mfa",
      "*.tokens",
      "*.secretEnc",
      "*.notesEnc",
      "vault",
      "*.vault",
    ],
    censor: "[redacted]",
    remove: false,
  },
  transport: isProd
    ? undefined
    : { target: "pino-pretty", options: { colorize: true, translateTime: "SYS:HH:MM:ss" } },
});

module.exports = logger;
