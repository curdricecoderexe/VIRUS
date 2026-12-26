"use strict";

const Bookmark = require("../models/Bookmark");
const searchService = require("../services/search.service");

searchService.register("bookmarks", async (ctx, term, limit) => {
  const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const rows = await Bookmark.find({
    user: ctx.userId,
    archived: false,
    $or: [{ title: rx }, { description: rx }, { url: rx }, { tags: rx }],
  })
    .select("title url siteName tags")
    .limit(limit)
    .lean();

  return rows.map((b) => ({
    id: String(b._id),
    type: "bookmarks",
    title: b.title || b.url,
    subtitle: b.siteName || b.url,
    url: "/bookmarks",
    score: searchService.scoreMatch(term, b.title, b.siteName, ...(b.tags || [])),
  }));
});
