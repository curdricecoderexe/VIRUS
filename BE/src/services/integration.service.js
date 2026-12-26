"use strict";

const jwt = require("jsonwebtoken");
const Integration = require("../models/Integration");
const ApiError = require("../utils/ApiError");
const env = require("../config/env");
const activity = require("./activity.service");
const { encrypt, decrypt } = require("../utils/crypto");
const registry = require("../integrations/registry");

const STATE_TTL = "10m";

// ── encrypted-secret helpers passed to connectors as `ctx` ──
function readSecret(integration) {
  if (!integration.secret) return null;
  try {
    return JSON.parse(decrypt(integration.secret));
  } catch {
    return null;
  }
}
async function storeSecret(integration, value) {
  integration.secret = encrypt(JSON.stringify(value));
  await integration.save();
}
const connectorCtx = (userId) => ({ userId: String(userId), readSecret, storeSecret });

// ── list / status ───────────────────────────────────────
async function list(userId) {
  const connected = await Integration.find({ user: userId }).lean();
  const byProvider = new Map(connected.map((c) => [c.provider, c]));
  return registry.list().map((def) => {
    const c = byProvider.get(def.key);
    return {
      ...def,
      connected: !!c,
      status: c?.status || null,
      account: c?.account || null,
      lastSyncAt: c?.lastSyncAt || null,
      lastSyncSummary: c?.lastSyncSummary || null,
      needsCredentials:
        def.authKind === "oauth" &&
        !(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REDIRECT_URI),
    };
  });
}

// ── connect ─────────────────────────────────────────────
async function connect(userId, provider, { token } = {}) {
  const def = registry.get(provider);
  if (!def) throw ApiError.notFound("Unknown integration");
  const impl = registry.getImpl(provider);

  if (def.authKind === "oauth") {
    const state = jwt.sign({ u: String(userId), p: provider }, env.JWT_ACCESS_SECRET, {
      expiresIn: STATE_TTL,
    });
    return { authKind: "oauth", authUrl: impl.getAuthUrl(state) };
  }

  if (def.authKind === "token") {
    if (!token) throw ApiError.badRequest("An API token is required");
    const { account, scopes, token: stored } = await impl.connectWithToken(token);
    const integration = await Integration.findOneAndUpdate(
      { user: userId, provider },
      { $set: { account, scopes, status: "connected", error: "" } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    await storeSecret(integration, stored);
    await activity.record({
      user: userId,
      type: "integration.connected",
      entityType: "Integration",
      entityId: integration._id,
      title: def.displayName,
    });
    return { authKind: "token", integration: integration.toJSON() };
  }

  // manual (linkedin) — nothing to connect; the tracker just works
  throw ApiError.badRequest(`${def.displayName} is a manual tracker — no connection needed`);
}

// ── oauth callback ──────────────────────────────────────
async function handleCallback(state, code) {
  let payload;
  try {
    payload = jwt.verify(state, env.JWT_ACCESS_SECRET);
  } catch {
    throw ApiError.badRequest("Invalid or expired OAuth state");
  }
  const { u: userId, p: provider } = payload;
  const impl = registry.getImpl(provider);
  if (!impl) throw ApiError.notFound("Unknown integration");

  const { account, scopes, token } = await impl.handleCallback(code, connectorCtx(userId));
  const integration = await Integration.findOneAndUpdate(
    { user: userId, provider },
    { $set: { account, scopes, status: "connected", error: "" } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  await storeSecret(integration, token);
  await activity.record({
    user: userId,
    type: "integration.connected",
    entityType: "Integration",
    entityId: integration._id,
    title: registry.get(provider).displayName,
  });
  return { provider, account };
}

// ── sync / disconnect ───────────────────────────────────
async function sync(userId, provider) {
  const integration = await Integration.findOne({ user: userId, provider }).select("+secret");
  if (!integration) throw ApiError.notFound(`${provider} is not connected`);
  const impl = registry.getImpl(provider);
  try {
    const result = await impl.sync(integration, connectorCtx(userId));
    integration.lastSyncAt = new Date();
    integration.lastSyncSummary = result.summary || {};
    if (result.cursor) integration.syncCursor = result.cursor;
    integration.status = "connected";
    integration.error = "";
    await integration.save();
    return result.summary || {};
  } catch (err) {
    integration.status = err.statusCode === 401 ? "expired" : "error";
    integration.error = err.message;
    await integration.save();
    throw err;
  }
}

async function disconnect(userId, provider) {
  const integration = await Integration.findOne({ user: userId, provider }).select("+secret");
  if (!integration) throw ApiError.notFound(`${provider} is not connected`);
  const impl = registry.getImpl(provider);
  try {
    await impl?.disconnect?.(integration);
  } catch {
    /* best-effort remote revoke */
  }
  await integration.deleteOne();
  return true;
}

module.exports = { list, connect, handleCallback, sync, disconnect };
