"use strict";

const File = require("../models/File");
const searchService = require("../services/search.service");

searchService.register("files", async (ctx, term, limit) => {
  const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const rows = await File.find({
    user: ctx.userId,
    archived: false,
    $or: [{ name: rx }, { originalName: rx }, { tags: rx }],
  })
    .select("name folder mime tags")
    .limit(limit)
    .lean();

  return rows.map((f) => ({
    id: String(f._id),
    type: "files",
    title: f.name,
    subtitle: f.folder || f.mime,
    url: "/files",
    score: searchService.scoreMatch(term, f.name, ...(f.tags || [])),
  }));
});
