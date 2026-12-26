"use strict";

const BaseAgent = require("./BaseAgent");
const { buildContext } = require("./contextBuilders");
const aiService = require("../services/ai.service");

/**
 * One config-driven agent used for every catalogue entry. Behaviour comes
 * entirely from the catalogue metadata (`systemInstructions`, permissions) plus
 * the user's `extraInstructions` — no per-agent subclass needed.
 */
class GenericAgent extends BaseAgent {
  async buildContext(ctx) {
    return buildContext(ctx.user.id, ctx.granted || []);
  }

  async run(ctx) {
    const system = [
      this.systemInstructions,
      "You are given a JSON snapshot of the owner's PersonalOS data. Ground every claim in it.",
      "Be concise and specific. Use short markdown sections and bullet points. Never invent data that isn't in the snapshot.",
      ctx.config?.extraInstructions ? `Owner's extra instructions: ${ctx.config.extraInstructions}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const prompt = [
      ctx.input ? `Request: ${ctx.input}` : `Task: ${this.description}`,
      "",
      "Data snapshot:",
      "```json",
      JSON.stringify(ctx.context, null, 1).slice(0, 12000),
      "```",
    ].join("\n");

    const { text, provider, model, tokens } = await aiService.complete({
      system,
      prompt,
      model: ctx.config?.model || undefined,
      maxTokens: 1800,
      userId: ctx.user?.id,
    });

    return {
      output: text,
      provider,
      model,
      tokens,
      permissionsUsed: this.requiredPermissions.filter((p) => (ctx.granted || []).includes(p)),
      toolsUsed: [],
    };
  }
}

module.exports = GenericAgent;
