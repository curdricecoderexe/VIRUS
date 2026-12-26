"use strict";

const Prompt = require("../models/Prompt");
const PromptVersion = require("../models/PromptVersion");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const { crudService } = require("../utils/crud");

const base = crudService(Prompt, {
  searchFields: ["title", "body"],
  allowedFilters: {
    category: {},
    favorite: {},
    archived: {},
    tag: { field: "tags", array: true },
  },
  defaultSort: "-updatedAt",
  populate: { path: "category", select: "name color" },
  titleField: "title",
});

const VAR_RE = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;

/** Merge `{{vars}}` found in the body with any declared variables. */
function reconcileVariables(body = "", declared = []) {
  const found = new Set();
  let m;
  while ((m = VAR_RE.exec(body)) !== null) found.add(m[1]);
  const byName = new Map((declared || []).map((v) => [v.name, v]));
  const out = [];
  for (const name of found) {
    out.push(byName.get(name) || { name, description: "", default: "" });
  }
  // keep declared-but-unused ones too (user may be mid-edit)
  for (const v of declared || []) if (!found.has(v.name)) out.push(v);
  return out;
}

async function snapshot(userId, prompt, changelog, createdBy = "owner") {
  return PromptVersion.create({
    user: userId,
    prompt: prompt._id,
    version: prompt.currentVersion,
    body: prompt.body,
    variables: prompt.variables,
    changelog,
    createdBy,
  });
}

async function create(userId, data) {
  const body = data.body || "";
  const prompt = await Prompt.create({
    ...data,
    user: userId,
    body,
    variables: reconcileVariables(body, data.variables),
    currentVersion: 1,
  });
  await snapshot(userId, prompt, "Initial version");
  await activity.record({
    user: userId,
    type: "prompt.created",
    entityType: "Prompt",
    entityId: prompt._id,
    title: prompt.title,
  });
  return prompt.populate({ path: "category", select: "name color" });
}

async function update(userId, id, data) {
  const prompt = await base.getById(userId, id);
  Object.assign(prompt, data);
  if (data.body !== undefined || data.variables !== undefined) {
    prompt.variables = reconcileVariables(prompt.body, prompt.variables);
  }
  await prompt.save();
  return prompt.populate({ path: "category", select: "name color" });
}

async function remove(userId, id) {
  const prompt = await base.getById(userId, id);
  await PromptVersion.deleteMany({ prompt: prompt._id });
  await prompt.deleteOne();
  return true;
}

async function saveVersion(userId, id, { changelog } = {}) {
  const prompt = await base.getById(userId, id);
  prompt.currentVersion += 1;
  await prompt.save();
  await snapshot(userId, prompt, changelog || `Version ${prompt.currentVersion}`);
  return prompt.populate({ path: "category", select: "name color" });
}

async function listVersions(userId, id) {
  await base.getById(userId, id);
  return PromptVersion.find({ user: userId, prompt: id }).sort({ version: -1 }).lean();
}

async function restore(userId, id, version) {
  const prompt = await base.getById(userId, id);
  const v = await PromptVersion.findOne({ user: userId, prompt: id, version });
  if (!v) throw ApiError.notFound("Version not found");
  prompt.body = v.body;
  prompt.variables = v.variables;
  prompt.currentVersion += 1;
  await prompt.save();
  await snapshot(userId, prompt, `Restored from v${version}`);
  return prompt.populate({ path: "category", select: "name color" });
}

async function duplicate(userId, id) {
  const src = await base.getById(userId, id);
  const copy = await Prompt.create({
    user: userId,
    title: `Copy of ${src.title}`,
    body: src.body,
    category: src.category,
    tags: src.tags,
    variables: src.variables,
    model: src.model,
    notes: src.notes,
    currentVersion: 1,
  });
  await snapshot(userId, copy, `Duplicated from "${src.title}"`);
  return copy.populate({ path: "category", select: "name color" });
}

/**
 * Prompt-improvement — heuristic, not an LLM. The agent-driven rewrite lands
 * with the AI agent system (phase 20). For now: static checks + conservative
 * scaffolding suggestions.
 */
async function improve(userId, { body, goal } = {}) {
  const text = String(body || "").trim();
  if (!text) throw ApiError.badRequest("Nothing to improve");

  const suggestions = [];
  const lower = text.toLowerCase();
  const hasRole = /^(you are|act as|you'?re a|as a[n]? )/i.test(text);
  const hasFormat = /(return|respond|output|format|as (json|a list|markdown|bullet))/i.test(lower);
  const hasConstraints = /(don'?t|do not|avoid|must|only|limit|concise|max )/i.test(lower);
  const vars = reconcileVariables(text, []);

  if (!hasRole) suggestions.push("Open with a role / persona line (e.g. “You are an expert …”).");
  if (!hasFormat) suggestions.push("State the expected output format explicitly.");
  if (!hasConstraints) suggestions.push("Add constraints or guardrails (length, tone, what to avoid).");
  if (text.length < 120) suggestions.push("Add more context — background, examples, or the audience.");
  if (!vars.length) suggestions.push("Parameterise the reusable parts with {{variables}}.");
  if (goal) suggestions.push(`Tune it toward your goal: “${goal}”.`);

  let revised = text;
  if (!hasRole) revised = `You are an expert assistant.\n\n${revised}`;
  if (!hasFormat) revised = `${revised}\n\nReturn the answer clearly and concisely.`;

  const aiService = require("./ai.service");
  if (await aiService.hasKey(userId)) {
    const { text: rewritten } = await aiService.complete({
      system:
        "You improve prompts. Rewrite the given prompt to be clearer and more effective, keeping any {{variables}} intact. Return ONLY the rewritten prompt, no commentary.",
      prompt: `${goal ? `Goal: ${goal}\n\n` : ""}Prompt:\n${text}`,
      maxTokens: 1200,
      userId,
    });
    if (rewritten) revised = rewritten;
    return { suggestions, revised, variablesDetected: vars.map((v) => v.name), pending: false };
  }

  return {
    suggestions,
    revised,
    variablesDetected: vars.map((v) => v.name),
    pending: true,
    note: "Heuristic suggestions. Set AI_API_KEY for an AI-rewritten version.",
  };
}

module.exports = {
  ...base,
  create,
  update,
  remove,
  saveVersion,
  listVersions,
  restore,
  duplicate,
  improve,
};
