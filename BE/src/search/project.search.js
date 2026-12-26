"use strict";

const Project = require("../models/Project");
const searchService = require("../services/search.service");

searchService.register("projects", async (ctx, term, limit) => {
  const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const rows = await Project.find({
    user: ctx.userId,
    $or: [{ name: rx }, { description: rx }, { technologies: rx }],
  })
    .select("name description technologies status")
    .limit(limit)
    .lean();

  return rows.map((p) => ({
    id: String(p._id),
    type: "projects",
    title: p.name,
    subtitle: p.technologies?.slice(0, 3).join(" · ") || p.status,
    url: `/projects/${p._id}`,
    score: searchService.scoreMatch(term, p.name, ...(p.technologies || [])),
  }));
});
