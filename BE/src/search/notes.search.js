"use strict";

const Note = require("../models/Note");
const searchService = require("../services/search.service");

searchService.register("notes", async (ctx, term, limit) => {
  const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const rows = await Note.find({
    user: ctx.userId,
    archived: false,
    $or: [{ title: rx }, { body: rx }, { tags: rx }],
  })
    .select("title excerpt folder tags")
    .limit(limit)
    .lean();

  return rows.map((n) => ({
    id: String(n._id),
    type: "notes",
    title: n.title,
    subtitle: n.folder || n.excerpt?.slice(0, 60) || "note",
    url: `/notes/${n._id}`,
    score: searchService.scoreMatch(term, n.title, ...(n.tags || [])),
  }));
});
