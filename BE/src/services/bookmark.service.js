"use strict";

const mongoose = require("mongoose");
const Bookmark = require("../models/Bookmark");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const { crudService } = require("../utils/crud");
const { fetchLinkPreview } = require("../utils/linkPreview");

const base = crudService(Bookmark, {
  searchFields: ["title", "description", "url"],
  allowedFilters: {
    folder: {},
    favorite: {},
    archived: {},
    tag: { field: "tags", array: true },
  },
  defaultSort: "-createdAt",
  populate: { path: "category", select: "name color" },
  titleField: "title",
});

async function create(userId, data) {
  const doc = { ...data, user: userId };
  // Best-effort metadata enrichment — never block the save on it.
  if (!doc.title || !doc.favicon || !doc.siteName) {
    try {
      const preview = await fetchLinkPreview(data.url);
      doc.title = doc.title || preview.title;
      doc.description = doc.description || preview.description || "";
      doc.favicon = preview.favicon || "";
      doc.siteName = preview.siteName || "";
    } catch {
      doc.title = doc.title || new URL(data.url).hostname;
    }
  }
  const bm = await Bookmark.create(doc);
  await activity.record({
    user: userId,
    type: "bookmark.added",
    entityType: "Bookmark",
    entityId: bm._id,
    title: bm.title || bm.url,
  });
  return bm.populate({ path: "category", select: "name color" });
}

async function update(userId, id, data) {
  const bm = await base.getById(userId, id);
  Object.assign(bm, data);
  await bm.save();
  return bm.populate({ path: "category", select: "name color" });
}

/**
 * On-demand page summary. Real LLM summarisation lands with the agent system
 * (phase 20); for now we pull the page's own description / lede.
 */
async function summarize(userId, id) {
  const bm = await base.getById(userId, id);
  const preview = await fetchLinkPreview(bm.url);
  const text = preview.text || preview.description || "";
  if (!text) throw ApiError.badRequest("Could not extract anything to summarise");

  const aiService = require("./ai.service");
  let summary = (preview.description || preview.text || "").slice(0, 1200);
  if (await aiService.hasKey(userId)) {
    const { text: generated } = await aiService.complete({
      system: "Summarise the web page content in 2–3 sentences. Be factual and neutral.",
      prompt: `Title: ${preview.title || bm.title}\n\nContent:\n${text.slice(0, 4000)}`,
      maxTokens: 300,
      userId,
    });
    if (generated) summary = generated;
  }
  bm.aiSummary = { text: summary.slice(0, 1200), generatedAt: new Date() };
  if (!bm.favicon && preview.favicon) bm.favicon = preview.favicon;
  if (!bm.siteName && preview.siteName) bm.siteName = preview.siteName;
  await bm.save();
  return bm.populate({ path: "category", select: "name color" });
}

async function folders(userId) {
  const rows = await Bookmark.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(String(userId)) } },
    {
      $group: {
        _id: "$folder",
        count: { $sum: 1 },
        archived: { $sum: { $cond: ["$archived", 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  return rows.map((r) => ({ folder: r._id || "", count: r.count, archived: r.archived }));
}

module.exports = { ...base, create, update, summarize, folders };
