"use strict";

const Prompt = require("../models/Prompt");
const searchService = require("../services/search.service");

searchService.register("prompts", async (ctx, term, limit) => {
  const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const rows = await Prompt.find({
    user: ctx.userId,
    archived: false,
    $or: [{ title: rx }, { body: rx }, { tags: rx }],
  })
    .select("title tags model")
    .limit(limit)
    .lean();

  return rows.map((p) => ({
    id: String(p._id),
    type: "prompts",
    title: p.title,
    subtitle: p.model || "prompt",
    url: `/prompts/${p._id}`,
    score: searchService.scoreMatch(term, p.title, ...(p.tags || [])),
  }));
});
