"use strict";

const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");
const { ALL: ALL_PERMS, FORBIDDEN_MODULES } = require("./permissions");

/**
 * Base class for every AI agent.
 *
 * Subclasses set: key, displayName, description, requiredPermissions[],
 * systemInstructions, and implement buildContext() and run().
 *
 * Guarantees enforced here (not per-agent):
 *  - the agent's requiredPermissions must be a subset of what the user granted
 *  - forbidden modules (vault, sessions) are never handed to buildContext
 *  - every execution is logged to AgentExecution (phase 20) with redacted io
 *  - agents receive `services`, never raw models, so ownership + validation hold
 */
class BaseAgent {
  constructor(def = {}) {
    this.key = def.key;
    this.displayName = def.displayName || def.key;
    this.description = def.description || "";
    this.requiredPermissions = def.requiredPermissions || [];
    this.systemInstructions = def.systemInstructions || "";
    this.tools = def.tools || [];

    const bad = this.requiredPermissions.filter((p) => !ALL_PERMS.includes(p));
    if (bad.length) {
      throw new Error(`Agent ${this.key}: unknown permissions ${bad.join(", ")}`);
    }
  }

  /** @returns {string[]} granted scopes not covering this agent's needs */
  missingPermissions(granted = []) {
    return this.requiredPermissions.filter((p) => !granted.includes(p));
  }

  assertPermitted(granted = []) {
    const missing = this.missingPermissions(granted);
    if (missing.length) {
      throw new ApiError(403, `Agent "${this.key}" is missing permissions`, {
        code: "AGENT_PERMISSION_DENIED",
        errors: missing.map((m) => ({ path: "permissions", message: m })),
      });
    }
  }

  // Subclasses override. Must only touch resources the granted scopes allow.
  // eslint-disable-next-line no-unused-vars
  async buildContext(ctx) {
    return {};
  }

  // Subclasses override with the real LLM call + tool loop.
  // eslint-disable-next-line no-unused-vars
  async run(ctx) {
    throw new Error(`Agent ${this.key}: run() not implemented`);
  }

  /**
   * Public entry point used by the controller.
   * @param {object} ctx
   * @param {object} ctx.user      { id, role, ... }
   * @param {string[]} ctx.granted granted permission scopes
   * @param {object} ctx.services  service registry (never raw models)
   * @param {object} ctx.input     user-supplied instruction / params
   */
  async execute(ctx) {
    this.assertPermitted(ctx.granted);

    for (const mod of FORBIDDEN_MODULES) {
      if (ctx.services && mod in ctx.services) {
        throw new Error(`Agent ${this.key}: forbidden module "${mod}" in service scope`);
      }
    }

    const startedAt = Date.now();
    logger.info({ agent: this.key, userId: ctx.user?.id }, "agent.execute start");

    try {
      const context = await this.buildContext(ctx);
      const result = await this.run({ ...ctx, context });
      logger.info(
        { agent: this.key, durationMs: Date.now() - startedAt },
        "agent.execute ok"
      );
      // TODO(phase 20): persist AgentExecution { status: 'succeeded', ... }
      return result;
    } catch (err) {
      logger.error({ agent: this.key, err }, "agent.execute failed");
      // TODO(phase 20): persist AgentExecution { status: 'failed', error }
      throw err;
    }
  }
}

module.exports = BaseAgent;
