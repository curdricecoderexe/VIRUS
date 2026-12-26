"use strict";

const Task = require("../models/Task");
const searchService = require("../services/search.service");

searchService.register("tasks", async (ctx, term, limit) => {
  const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const rows = await Task.find({
    user: ctx.userId,
    $or: [{ title: rx }, { description: rx }, { tags: rx }],
  })
    .select("title status project tags")
    .limit(limit)
    .lean();

  return rows.map((t) => ({
    id: String(t._id),
    type: "tasks",
    title: t.title,
    subtitle: t.status.toLowerCase().replace("_", " "),
    url: t.project ? `/projects/${t.project}` : "/tasks",
    score: searchService.scoreMatch(term, t.title, ...(t.tags || [])),
  }));
});
