"use strict";

const Agent = require("../models/Agent");
const AgentExecution = require("../models/AgentExecution");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const aiService = require("./ai.service");
const registry = require("../agents/registry");
const { OPT_IN, ALL: ALL_PERMS } = require("../agents/permissions");

function statusFor(def, doc) {
  if (!doc || !doc.enabled) return "disabled";
  const granted = doc.permissions || [];
  const missing = def.requiredPermissions.filter((p) => !granted.includes(p));
  return missing.length ? "needs-permissions" : "ready";
}

async function list(userId) {
  const docs = await Agent.find({ user: userId }).lean();
  const byKey = new Map(docs.map((d) => [d.key, d]));
  return registry.list().map((def) => {
    const doc = byKey.get(def.key);
    return {
      ...def,
      allPermissions: [...def.requiredPermissions, ...(def.optionalPermissions || [])],
      optIn: [...def.requiredPermissions, ...(def.optionalPermissions || [])].filter((p) => OPT_IN.includes(p)),
      enabled: !!doc?.enabled,
      permissions: doc?.permissions || [],
      config: doc?.config || { model: "", temperature: 0.3, extraInstructions: "" },
      lastRunAt: doc?.lastRunAt || null,
      status: statusFor(def, doc),
    };
  });
}

async function getOne(userId, key) {
  const def = registry.get(key);
  if (!def) throw ApiError.notFound("Unknown agent");
  const doc = await Agent.findOne({ user: userId, key }).lean();
  const execDocs = await AgentExecution.find({ user: userId, key })
    .select("status output tokens provider durationMs startedAt error")
    .sort({ startedAt: -1 })
    .limit(10)
    .lean();
  const executions = execDocs.map((e) => ({ ...e, id: String(e._id) }));
  return {
    ...def,
    allPermissions: [...def.requiredPermissions, ...(def.optionalPermissions || [])],
    enabled: !!doc?.enabled,
    permissions: doc?.permissions || [],
    config: doc?.config || { model: "", temperature: 0.3, extraInstructions: "" },
    lastRunAt: doc?.lastRunAt || null,
    status: statusFor(def, doc),
    aiConfigured: await aiService.hasKey(userId),
    executions,
  };
}

async function configure(userId, key, data) {
  const def = registry.get(key);
  if (!def) throw ApiError.notFound("Unknown agent");

  if (data.permissions) {
    const allowed = new Set([...def.requiredPermissions, ...(def.optionalPermissions || [])]);
    const bad = data.permissions.filter((p) => !ALL_PERMS.includes(p) || !allowed.has(p));
    if (bad.length) throw ApiError.badRequest(`Permissions not valid for this agent: ${bad.join(", ")}`);
  }

  const doc = await Agent.findOneAndUpdate(
    { user: userId, key },
    { $set: cleanUpdate(data) },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return { ...(await getOne(userId, key)), ...doc.toJSON() };
}

function cleanUpdate(d) {
  const out = {};
  if (d.enabled !== undefined) out.enabled = d.enabled;
  if (d.permissions !== undefined) out.permissions = d.permissions;
  if (d.config) {
    if (d.config.model !== undefined) out["config.model"] = d.config.model;
    if (d.config.temperature !== undefined) out["config.temperature"] = d.config.temperature;
    if (d.config.extraInstructions !== undefined) out["config.extraInstructions"] = d.config.extraInstructions;
  }
  return out;
}

async function run(userId, key, input, user) {
  const def = registry.get(key);
  if (!def) throw ApiError.notFound("Unknown agent");
  const doc = await Agent.findOne({ user: userId, key });
  if (!doc || !doc.enabled) throw ApiError.badRequest("Enable this agent first");

  const impl = registry.getImpl(key);
  const execution = await AgentExecution.create({
    user: userId,
    agent: doc._id,
    key,
    status: "running",
    input: String(input || "").slice(0, 2000),
  });
  const startedAt = Date.now();

  try {
    const result = await impl.execute({
      user: { id: userId, role: user?.role },
      granted: doc.permissions || [],
      config: doc.config,
      input,
      services: {}, // GenericAgent uses services internally; forbidden-module guard passes
    });

    execution.status = "succeeded";
    execution.output = String(result.output || "").slice(0, 8000);
    execution.tokens = result.tokens || { prompt: 0, completion: 0 };
    execution.provider = result.provider || "";
    execution.toolsUsed = result.toolsUsed || [];
    execution.permissionsUsed = result.permissionsUsed || [];
    execution.durationMs = Date.now() - startedAt;
    await execution.save();

    doc.lastRunAt = new Date();
    await doc.save();

    await activity.record({
      user: userId,
      type: "agent.executed",
      entityType: "Agent",
      entityId: doc._id,
      title: def.displayName,
    });

    return { execution: execution.toJSON(), output: result.output, provider: result.provider };
  } catch (err) {
    execution.status = "failed";
    execution.error = err.message;
    execution.durationMs = Date.now() - startedAt;
    await execution.save();
    throw err;
  }
}

async function listExecutions(userId, key) {
  const rows = await AgentExecution.find({ user: userId, ...(key ? { key } : {}) })
    .sort({ startedAt: -1 })
    .limit(50)
    .lean();
  return rows.map((e) => ({ ...e, id: String(e._id) }));
}

async function getExecution(userId, id) {
  const e = await AgentExecution.findOne({ _id: id, user: userId }).lean();
  if (!e) throw ApiError.notFound("Execution not found");
  return e;
}

/** Latest daily-review output, for the dashboard `ai` widget. */
async function latestDailyReview(userId) {
  return AgentExecution.findOne({ user: userId, key: "daily-review", status: "succeeded" })
    .select("output startedAt")
    .sort({ startedAt: -1 })
    .lean();
}

module.exports = {
  list,
  getOne,
  configure,
  run,
  listExecutions,
  getExecution,
  latestDailyReview,
};
