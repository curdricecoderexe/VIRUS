"use strict";

const logger = require("../utils/logger");
const aiService = require("../services/ai.service");
const briefingService = require("../services/briefing.service");
const { TOOLS, get: getTool } = require("./tools");

const MAX_ROUNDS = 6; // tool-call loops before we force a text answer
const MAX_HISTORY = 20; // normalised turns kept from the client

function systemPrompt(user) {
  const now = new Date();
  return [
    "You are the assistant inside PersonalOS, a private personal-productivity app.",
    `The user is ${user.name}. Today is ${now.toLocaleDateString("en-GB", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })} (${now.toISOString()}).`,
    "",
    "You can read and change the user's data through the provided tools: tasks,",
    "notes, reminders, calendar, finance, projects, habits, bookmarks and contacts.",
    "Guidelines:",
    "- To update or delete something, first call `search` (or a list_* tool) to get its id.",
    "- Prefer one clear action per request. Confirm what you did in one or two sentences.",
    "- For dates, resolve relative phrases ('tomorrow', 'next Friday') to ISO yourself.",
    "- Deletes are permanent — only delete when the user clearly asked to.",
    "- If a request is ambiguous or you can't find the item, ask a short clarifying question instead of guessing.",
    "- Never expose raw ids in your reply unless the user asks; refer to items by name.",
    "- You cannot access the password vault or account security settings.",
  ].join("\n");
}

/**
 * One assistant turn.
 * @param {object} user   req.user
 * @param {object} body   { message, history }
 * @returns {{ reply, actions, history, provider, model }}
 */
async function chat(user, { message, history = [] }) {
  const ctx = { userId: String(user.id || user._id), user };

  const messages = normaliseHistory(history);
  messages.push({ role: "user", content: String(message || "").slice(0, 4000) });

  const actions = [];
  let provider = "mock";
  let model = "";

  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    // eslint-disable-next-line no-await-in-loop
    const res = await aiService.chat({
      system: systemPrompt(user),
      messages,
      tools: round === MAX_ROUNDS - 1 ? [] : TOOLS, // last round: force a text answer
      maxTokens: 1400,
      userId: ctx.userId,
    });
    provider = res.provider;
    model = res.model;

    logger.info(
      { round, provider, toolCallsSent: round === MAX_ROUNDS - 1 ? 0 : TOOLS.length, toolCallsReturned: res.toolCalls?.length || 0, textLen: (res.text || "").length },
      "assistant debug: round result"
    );

    if (!res.toolCalls?.length) {
      messages.push({ role: "assistant", content: res.text });
      return { reply: res.text, actions, history: exportHistory(messages), provider, model };
    }

    messages.push({ role: "assistant", content: res.text, toolCalls: res.toolCalls });

    const results = [];
    for (const call of res.toolCalls) {
      const tool = getTool(call.name);
      if (!tool) {
        results.push({ id: call.id, name: call.name, output: { error: `Unknown tool ${call.name}` } });
        continue;
      }
      try {
        // eslint-disable-next-line no-await-in-loop
        const output = await tool.run(call.input || {}, ctx);
        results.push({ id: call.id, name: call.name, output });
        actions.push({ tool: call.name, input: redact(call.input), ok: true });
      } catch (err) {
        logger.warn({ err, tool: call.name }, "assistant tool failed");
        results.push({ id: call.id, name: call.name, output: { error: err.message } });
        actions.push({ tool: call.name, input: redact(call.input), ok: false, error: err.message });
      }
    }
    messages.push({ role: "tool", results });
  }

  // Ran out of rounds — ask the model one more time with no tools.
  const final = await aiService.chat({
    system: systemPrompt(user),
    messages,
    tools: [],
    maxTokens: 800,
    userId: ctx.userId,
  });
  messages.push({ role: "assistant", content: final.text });
  return {
    reply: final.text || "I did a few steps but couldn't wrap up — check the results above.",
    actions,
    history: exportHistory(messages),
    provider: final.provider,
    model: final.model,
  };
}

async function suggestions(user) {
  const b = await briefingService.build(user);
  const out = [];
  if (b.focus.overdueTasks) out.push("What tasks am I behind on?");
  if (b.focus.tasksDueToday.length) out.push("Summarise what's due today");
  out.push("Add a task", "What did I work on this week?");
  return { greeting: b.greeting, summary: b.summary, prompts: out.slice(0, 4) };
}

// ── history helpers ──────────────────────────────────────
function normaliseHistory(history) {
  return (Array.isArray(history) ? history : [])
    .slice(-MAX_HISTORY)
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
}

/** Strip tool-call plumbing — the client only needs the visible turns. */
function exportHistory(messages) {
  return messages
    .filter((m) => (m.role === "user" || m.role === "assistant") && m.content)
    .map((m) => ({ role: m.role, content: m.content }))
    .slice(-MAX_HISTORY);
}

function redact(input) {
  const o = { ...(input || {}) };
  for (const k of Object.keys(o)) {
    if (typeof o[k] === "string" && o[k].length > 120) o[k] = `${o[k].slice(0, 117)}…`;
  }
  return o;
}

module.exports = { chat, suggestions };
