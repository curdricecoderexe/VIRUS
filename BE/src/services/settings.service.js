"use strict";

const User = require("../models/User");
const Session = require("../models/Session");
const VaultKey = require("../models/VaultKey");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const crypto = require("../utils/crypto");
const env = require("../config/env");
const aiService = require("./ai.service");

async function loadUser(userId) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.unauthorized();
  return user;
}

const PROVIDER_LABELS = { anthropic: "Anthropic (Claude)", openai: "OpenAI", gemini: "Google Gemini" };

/** Full settings payload for the Settings page. */
async function get(userId) {
  const [user, sessionCount, vaultKey, keyDoc] = await Promise.all([
    loadUser(userId),
    Session.countDocuments({ user: userId, revokedAt: null }),
    VaultKey.exists({ user: userId }),
    User.findById(userId).select("+aiApiKeyEnc aiSettings").lean(),
  ]);
  const u = user.toJSON();
  const a = keyDoc?.aiSettings || {};

  let apiKeyHint = "";
  if (keyDoc?.aiApiKeyEnc) {
    try {
      const k = crypto.decrypt(keyDoc.aiApiKeyEnc);
      apiKeyHint = k.length > 8 ? `…${k.slice(-4)}` : "set";
    } catch {
      apiKeyHint = "set";
    }
  }
  const effectiveProvider = a.provider || env.AI_PROVIDER || "anthropic";
  return {
    profile: {
      name: u.name,
      email: u.email,
      avatarUrl: u.avatarUrl || "",
      handle: u.handle || "",
      social: u.social || [],
    },
    appearance: {
      theme: u.preferences?.theme || "dark",
      timezone: u.preferences?.timezone || "UTC",
      weekStart: u.preferences?.weekStart ?? 1,
    },
    notifications: u.preferences?.notifications || {
      inapp: true,
      email: false,
      browser: false,
      remindersLeadMinutes: 30,
    },
    ai: {
      financeAccess: !!u.aiSettings?.financeAccess,
      provider: a.provider || "",
      model: a.model || "",
      hasApiKey: !!keyDoc?.aiApiKeyEnc,
      apiKeyHint,
      envKeyPresent: !!env.AI_API_KEY,
      envProvider: env.AI_PROVIDER,
      effectiveProvider,
      providerLabel: PROVIDER_LABELS[effectiveProvider] || effectiveProvider,
      defaultModels: aiService.DEFAULT_MODELS,
    },
    security: {
      mfaEnabled: !!u.mfa?.enabled,
      activeSessions: sessionCount,
      vaultInitialized: !!vaultKey,
      passwordUpdatedAt: u.updatedAt,
    },
  };
}

async function updateProfile(userId, data) {
  const user = await loadUser(userId);
  if (data.name !== undefined) user.name = data.name;
  if (data.avatarUrl !== undefined) user.avatarUrl = data.avatarUrl;
  if (data.handle !== undefined) user.handle = data.handle ? data.handle.toLowerCase() : undefined;
  if (data.social !== undefined) user.social = data.social;
  try {
    await user.save();
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict("That handle is already taken");
    throw err;
  }
  await activity.record({ user: userId, type: "profile.updated", entityType: "User", entityId: userId, title: "Profile" });
  return get(userId);
}

async function updateAppearance(userId, data) {
  const user = await loadUser(userId);
  user.preferences = user.preferences || {};
  if (data.theme !== undefined) user.preferences.theme = data.theme;
  if (data.timezone !== undefined) user.preferences.timezone = data.timezone;
  if (data.weekStart !== undefined) user.preferences.weekStart = data.weekStart;
  await user.save();
  return get(userId);
}

async function updateNotifications(userId, data) {
  const user = await loadUser(userId);
  user.preferences = user.preferences || {};
  const n = user.preferences.notifications || {};
  user.preferences.notifications = {
    inapp: data.inapp ?? n.inapp ?? true,
    email: data.email ?? n.email ?? false,
    browser: data.browser ?? n.browser ?? false,
    remindersLeadMinutes: data.remindersLeadMinutes ?? n.remindersLeadMinutes ?? 30,
  };
  user.markModified("preferences.notifications");
  await user.save();
  return get(userId);
}

async function updateAi(userId, data) {
  const user = await User.findById(userId).select("+aiApiKeyEnc");
  if (!user) throw ApiError.unauthorized();
  user.aiSettings = user.aiSettings || {};

  if (data.financeAccess !== undefined) user.aiSettings.financeAccess = data.financeAccess;
  if (data.defaultModel !== undefined) user.aiSettings.defaultModel = data.defaultModel;
  if (data.provider !== undefined) user.aiSettings.provider = data.provider; // "" clears
  if (data.model !== undefined) user.aiSettings.model = data.model;

  // apiKey: a non-empty string sets it (encrypted), an empty string clears it,
  // `undefined` (field absent) leaves it untouched.
  if (data.apiKey !== undefined) {
    user.aiApiKeyEnc = data.apiKey ? crypto.encrypt(data.apiKey) : null;
    user.markModified("aiApiKeyEnc");
  }

  await user.save();
  aiService.bustConfig(userId);
  return get(userId);
}

/** Fire a tiny real request so the user can confirm their key works. */
async function testAi(userId) {
  const provider = await aiService.providerFor(userId);
  if (provider === "mock") {
    return { ok: false, provider: "mock", message: "No API key configured yet." };
  }
  try {
    const res = await aiService.complete({
      system: "Reply with exactly: OK",
      prompt: "ping",
      maxTokens: 20,
      userId,
    });
    if (res.provider === "mock") {
      return { ok: false, provider, message: "The request fell back to mock — check the key." };
    }
    return { ok: true, provider: res.provider, model: res.model, sample: res.text.slice(0, 120) };
  } catch (err) {
    return { ok: false, provider, message: err.message };
  }
}

module.exports = {
  get,
  updateProfile,
  updateAppearance,
  updateNotifications,
  updateAi,
  testAi,
};
