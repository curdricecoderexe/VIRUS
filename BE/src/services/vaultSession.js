"use strict";

const logger = require("../utils/logger");

/**
 * In-memory hold for unlocked vault DEKs. A DEK lives here only between an
 * explicit `POST /api/vault/unlock` and either `POST /lock`, the idle TTL, or a
 * process restart. It is never written to disk, a database, or a log.
 *
 * Single-process only — this does not survive a restart and is not shared across
 * a cluster (acceptable for the single-owner deployment; revisit with Redis if
 * the API is ever horizontally scaled).
 */

const TTL_MS = 15 * 60 * 1000; // 15 min idle
const store = new Map(); // userId -> { dek: Buffer, expiresAt: number }

function unlock(userId, dek) {
  store.set(String(userId), { dek, expiresAt: Date.now() + TTL_MS });
}

/** Returns the DEK and slides the expiry forward, or null if locked/expired. */
function get(userId) {
  const entry = store.get(String(userId));
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(String(userId));
    return null;
  }
  entry.expiresAt = Date.now() + TTL_MS; // sliding window on use
  return entry.dek;
}

function isUnlocked(userId) {
  return get(userId) !== null;
}

function expiresAt(userId) {
  const entry = store.get(String(userId));
  return entry ? new Date(entry.expiresAt).toISOString() : null;
}

function lock(userId) {
  store.delete(String(userId));
}

// Periodic sweep so abandoned sessions don't sit in memory until next access.
const sweep = setInterval(() => {
  const now = Date.now();
  for (const [k, v] of store.entries()) {
    if (now > v.expiresAt) store.delete(k);
  }
}, 60 * 1000);
sweep.unref?.();

process.on("exit", () => store.clear());
process.on("SIGINT", () => store.clear());
process.on("SIGTERM", () => store.clear());

logger.debug("vaultSession ready (in-memory, 15m idle TTL)");

module.exports = { unlock, get, isUnlocked, expiresAt, lock, TTL_MS };
