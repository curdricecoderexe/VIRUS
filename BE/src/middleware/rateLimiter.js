"use strict";

const rateLimit = require("express-rate-limit");
const env = require("../config/env");

const json = (req, res) =>
  res.status(429).json({
    success: false,
    message: "Too many requests, slow down.",
    code: "RATE_LIMITED",
  });

/** Global limiter — generous; protects against runaway clients. */
const globalLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: json,
  skip: () => env.isTest,
});

/** Tight limiter for auth endpoints — brute-force resistance. */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: json,
  skip: () => env.isTest,
});

/** Very tight limiter for expensive AI endpoints. */
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: json,
  skip: () => env.isTest,
});

/**
 * Vault key operations (setup / unlock / passphrase change). Brute-force
 * resistance for the vault passphrase, independent of the login limiter.
 */
const vaultLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: json,
  skip: () => env.isTest,
});

/** Data export/import — heavy full-account reads/writes. */
const dataLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: json,
  skip: () => env.isTest,
});

/**
 * Connection invites (POST /connections). Since registration is open, a
 * by-email lookup is a soft enumeration oracle — this doesn't close that
 * fully (see docs/ROADMAP.md Phase 24 notes), it just raises the cost.
 */
const connectionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: json,
  skip: () => env.isTest,
});

module.exports = {
  globalLimiter,
  authLimiter,
  aiLimiter,
  vaultLimiter,
  dataLimiter,
  connectionLimiter,
};
