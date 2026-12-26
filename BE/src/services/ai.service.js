"use strict";

const env = require("../config/env");
const logger = require("../utils/logger");
const crypto = require("../utils/crypto");

/**
 * Provider-agnostic LLM layer.
 *
 * Config is resolved per call: a user's saved settings (Settings → AI, key
 * stored AES-256-GCM encrypted) win over the `AI_PROVIDER` / `AI_API_KEY` /
 * `AI_MODEL` environment values. With no key anywhere, every call falls back to
 * a deterministic `mock` so the app stays functional and testable.
 *
 * Two entry points, both take an optional `userId`:
 *   complete({ system, prompt, userId })          → one-shot text
 *   chat({ system, messages, tools, userId })     → multi-turn + tool calling
 *
 * `messages` is a normalised transcript the adapters translate per provider:
 *   { role: "user",      content: "…" }
 *   { role: "assistant", content: "…", toolCalls: [{ id, name, input }] }
 *   { role: "tool",      results: [{ id, name, output }] }
 */

const DEFAULT_MODELS = {
  anthropic: "claude-sonnet-5",
  openai: "gpt-4o-mini",
  gemini: "gemini-2.0-flash",
};

// Small TTL cache so an agentic loop doesn't hit the DB on every round.
const configCache = new Map(); // userId -> { value, expires }
const CONFIG_TTL = 60_000;

/**
 * @returns {Promise<{ provider, apiKey, model, source: "user"|"env"|"none" }>}
 */
async function resolveConfig(userId) {
  if (userId) {
    const cached = configCache.get(String(userId));
    if (cached && cached.expires > Date.now()) return cached.value;

    let user = null;
    try {
      const User = require("../models/User");
      user = await User.findById(userId).select("+aiApiKeyEnc aiSettings").lean();
    } catch (err) {
      logger.warn({ err }, "ai config: could not load user settings");
    }
    const a = user?.aiSettings || {};
    if (user?.aiApiKeyEnc) {
      let apiKey = "";
      try {
        apiKey = crypto.decrypt(user.aiApiKeyEnc);
      } catch (err) {
        logger.warn({ err }, "ai config: stored key failed to decrypt");
      }
      if (apiKey) {
        const value = {
          provider: a.provider || env.AI_PROVIDER || "anthropic",
          apiKey,
          model: a.model || env.AI_MODEL || "",
          source: "user",
        };
        configCache.set(String(userId), { value, expires: Date.now() + CONFIG_TTL });
        return value;
      }
    }
  }

  if (env.AI_API_KEY) {
    return {
      provider: env.AI_PROVIDER || "anthropic",
      apiKey: env.AI_API_KEY,
      model: env.AI_MODEL || "",
      source: "env",
    };
  }
  return { provider: "mock", apiKey: "", model: "", source: "none" };
}

/** Invalidate the cache for a user (called after Settings → AI is saved). */
function bustConfig(userId) {
  configCache.delete(String(userId));
}

function modelFor(cfg, override) {
  return override || cfg.model || DEFAULT_MODELS[cfg.provider] || DEFAULT_MODELS.anthropic;
}

// ── Anthropic ────────────────────────────────────────────
const anthropicClients = new Map(); // apiKey -> client
function anthropic(apiKey) {
  if (anthropicClients.has(apiKey)) return anthropicClients.get(apiKey);
  const Anthropic = require("@anthropic-ai/sdk");
  const c = new Anthropic({ apiKey });
  anthropicClients.set(apiKey, c);
  return c;
}

async function anthropicChat({ system, messages, tools, model, maxTokens, apiKey }) {
  const msgs = messages.map((m) => {
    if (m.role === "tool") {
      return {
        role: "user",
        content: m.results.map((r) => ({
          type: "tool_result",
          tool_use_id: r.id,
          content: stringify(r.output),
        })),
      };
    }
    if (m.role === "assistant") {
      const blocks = [];
      if (m.content) blocks.push({ type: "text", text: m.content });
      for (const tc of m.toolCalls || []) {
        blocks.push({ type: "tool_use", id: tc.id, name: tc.name, input: tc.input });
      }
      return { role: "assistant", content: blocks };
    }
    return { role: "user", content: m.content };
  });

  const res = await anthropic(apiKey).messages.create({
    model,
    max_tokens: maxTokens,
    system,
    messages: msgs,
    ...(tools?.length
      ? {
          tools: tools.map((t) => ({
            name: t.name,
            description: t.description,
            input_schema: t.input_schema,
          })),
        }
      : {}),
  });

  const text = res.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
  const toolCalls = res.content
    .filter((b) => b.type === "tool_use")
    .map((b) => ({ id: b.id, name: b.name, input: b.input || {} }));

  return {
    text,
    toolCalls,
    model: res.model,
    tokens: {
      prompt: res.usage?.input_tokens || 0,
      completion: res.usage?.output_tokens || 0,
    },
  };
}

// ── OpenAI (chat completions) ────────────────────────────
async function openaiChat({ system, messages, tools, model, maxTokens, apiKey }) {
  const msgs = [{ role: "system", content: system }];
  for (const m of messages) {
    if (m.role === "tool") {
      for (const r of m.results) {
        msgs.push({ role: "tool", tool_call_id: r.id, content: stringify(r.output) });
      }
    } else if (m.role === "assistant") {
      msgs.push({
        role: "assistant",
        content: m.content || null,
        ...(m.toolCalls?.length
          ? {
              tool_calls: m.toolCalls.map((tc) => ({
                id: tc.id,
                type: "function",
                function: { name: tc.name, arguments: JSON.stringify(tc.input || {}) },
              })),
            }
          : {}),
      });
    } else {
      msgs.push({ role: "user", content: m.content });
    }
  }

  const body = {
    model,
    max_tokens: maxTokens,
    messages: msgs,
    ...(tools?.length
      ? {
          tools: tools.map((t) => ({
            type: "function",
            function: {
              name: t.name,
              description: t.description,
              parameters: t.input_schema,
            },
          })),
        }
      : {}),
  };

  const res = await fetchJson("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  const choice = res.choices?.[0]?.message || {};
  const toolCalls = (choice.tool_calls || []).map((tc) => ({
    id: tc.id,
    name: tc.function?.name,
    input: safeParse(tc.function?.arguments),
  }));
  return {
    text: (choice.content || "").trim(),
    toolCalls,
    model: res.model || model,
    tokens: {
      prompt: res.usage?.prompt_tokens || 0,
      completion: res.usage?.completion_tokens || 0,
    },
  };
}

// Gemini's function-calling schema is a restricted OpenAPI subset — it
// rejects plain-JSON-Schema keys like additionalProperties/$schema with a
// generic "Cannot find field" 400.
const GEMINI_UNSUPPORTED_SCHEMA_KEYS = new Set(["additionalProperties", "$schema"]);

function toGeminiSchema(schema) {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema);
  if (!schema || typeof schema !== "object") return schema;
  const out = {};
  for (const [k, v] of Object.entries(schema)) {
    if (GEMINI_UNSUPPORTED_SCHEMA_KEYS.has(k)) continue;
    out[k] = toGeminiSchema(v);
  }
  return out;
}

// ── Gemini (generateContent) ─────────────────────────────
async function geminiChat({ system, messages, tools, model, maxTokens, apiKey }) {
  const contents = [];
  for (const m of messages) {
    if (m.role === "tool") {
      contents.push({
        role: "user",
        parts: m.results.map((r) => ({
          functionResponse: { name: r.name, response: { result: r.output } },
        })),
      });
    } else if (m.role === "assistant") {
      const parts = [];
      if (m.content) parts.push({ text: m.content });
      for (const tc of m.toolCalls || []) {
        parts.push({
          functionCall: { name: tc.name, args: tc.input || {} },
          ...(tc.thoughtSignature ? { thoughtSignature: tc.thoughtSignature } : {}),
        });
      }
      contents.push({ role: "model", parts });
    } else {
      contents.push({ role: "user", parts: [{ text: m.content }] });
    }
  }

  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents,
    generationConfig: { maxOutputTokens: maxTokens },
    ...(tools?.length
      ? {
          tools: [
            {
              functionDeclarations: tools.map((t) => ({
                name: t.name,
                description: t.description,
                parameters: toGeminiSchema(t.input_schema),
              })),
            },
          ],
        }
      : {}),
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const res = await fetchJson(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  const parts = res.candidates?.[0]?.content?.parts || [];
  const text = parts
    .filter((p) => p.text)
    .map((p) => p.text)
    .join("\n")
    .trim();
  const toolCalls = parts
    .filter((p) => p.functionCall)
    .map((p, i) => ({
      id: `${p.functionCall.name}-${i}`,
      name: p.functionCall.name,
      input: p.functionCall.args || {},
      ...(p.thoughtSignature ? { thoughtSignature: p.thoughtSignature } : {}),
    }));
  logger.info(
    {
      toolsDeclared: !!body.tools,
      finishReason: res.candidates?.[0]?.finishReason,
      partsCount: parts.length,
      partKinds: parts.map((p) => Object.keys(p).join("+")),
      toolCallsCount: toolCalls.length,
      textLen: text.length,
    },
    "geminiChat debug: raw response shape"
  );
  return {
    text,
    toolCalls,
    model,
    tokens: {
      prompt: res.usageMetadata?.promptTokenCount || 0,
      completion: res.usageMetadata?.candidatesTokenCount || 0,
    },
  };
}

// ── Public API ───────────────────────────────────────────

async function chat({
  system,
  messages = [],
  tools = [],
  model,
  maxTokens = 1800,
  userId,
} = {}) {
  const cfg = await resolveConfig(userId);
  const useModel = modelFor(cfg, model);

  if (cfg.provider === "mock" || !cfg.apiKey) {
    return mockChat({ system, messages, tools, model: useModel });
  }

  const args = {
    system: system || "",
    messages,
    tools,
    model: useModel,
    maxTokens,
    apiKey: cfg.apiKey,
  };
  try {
    let out;
    if (cfg.provider === "openai") out = await openaiChat(args);
    else if (cfg.provider === "gemini") out = await geminiChat(args);
    else out = await anthropicChat(args);
    return { ...out, provider: cfg.provider };
  } catch (err) {
    logger.error({ err, provider: cfg.provider }, "ai.chat failed — falling back to mock");
    return mockChat({ system, messages, tools, model: useModel, error: err.message });
  }
}

async function complete({ system, prompt, model, maxTokens = 1500, userId } = {}) {
  const out = await chat({
    system,
    messages: [{ role: "user", content: String(prompt || "") }],
    maxTokens,
    model,
    userId,
  });
  return { text: out.text, provider: out.provider, model: out.model, tokens: out.tokens };
}

/** True when a real key is resolvable (user setting or env). */
async function hasKey(userId) {
  const cfg = await resolveConfig(userId);
  return cfg.source !== "none" && !!cfg.apiKey;
}

/** The provider that would actually be used ("mock" when unconfigured). */
async function providerFor(userId) {
  const cfg = await resolveConfig(userId);
  return cfg.apiKey ? cfg.provider : "mock";
}

// ── Mock ─────────────────────────────────────────────────
function mockChat({ system, messages, tools, model, error }) {
  const last = [...messages].reverse().find((m) => m.role === "user");
  const ask = String(last?.content || "").slice(0, 400);
  const toolList = tools.map((t) => t.name).slice(0, 8).join(", ");
  const text = [
    error
      ? `⚠️ AI request failed (${error}). Showing a placeholder.`
      : "⚙️ AI provider not configured — placeholder reply.",
    "Add a provider + API key in Settings → AI (or BE/.env) for real answers.",
    "",
    ask ? `You said: “${ask}”` : "",
    tools.length ? `Tools I could call once configured: ${toolList}…` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return {
    text,
    toolCalls: [],
    provider: "mock",
    model: `mock:${model}`,
    tokens: { prompt: Math.ceil(ask.length / 4), completion: Math.ceil(text.length / 4) },
  };
}

// ── helpers ──────────────────────────────────────────────
async function fetchJson(url, opts) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch(url, { ...opts, signal: controller.signal });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = json.error?.message || json.error?.[0]?.message || `HTTP ${res.status}`;
      throw new Error(msg);
    }
    return json;
  } finally {
    clearTimeout(t);
  }
}

function stringify(v) {
  return typeof v === "string" ? v : JSON.stringify(v ?? null);
}
function safeParse(s) {
  try {
    return JSON.parse(s || "{}");
  } catch {
    return {};
  }
}

module.exports = {
  chat,
  complete,
  hasKey,
  providerFor,
  resolveConfig,
  bustConfig,
  DEFAULT_MODELS,
};
