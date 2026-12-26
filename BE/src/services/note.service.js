"use strict";

const Note = require("../models/Note");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const { crudService } = require("../utils/crud");

const base = crudService(Note, {
  searchFields: ["title", "body"],
  allowedFilters: {
    folder: {},
    favorite: {},
    archived: {},
    tag: { field: "tags", array: true },
  },
  defaultSort: "-updatedAt",
  activity: { create: "note.created", update: "note.updated" },
  titleField: "title",
});

const WIKI_RE = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;

/** Titles referenced as `[[Title]]` (or `[[Title|alias]]`) in a body. */
function extractWikiTitles(body = "") {
  const out = new Set();
  let m;
  while ((m = WIKI_RE.exec(body)) !== null) {
    const t = m[1].trim();
    if (t) out.add(t);
  }
  return [...out];
}

/** Rough markdown → plain text, first ~200 chars, for previews / search. */
function deriveExcerpt(body = "") {
  return body
    .replace(WIKI_RE, "$1")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_~-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

/** Resolve `[[Title]]` refs in `body` to this user's note ids (case-insensitive). */
async function resolveLinks(userId, body, selfId) {
  const titles = extractWikiTitles(body);
  if (!titles.length) return [];
  const rows = await Note.find({
    user: userId,
    title: { $in: titles.map((t) => new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")) },
  })
    .select("_id")
    .lean();
  return rows.map((r) => r._id).filter((id) => !selfId || String(id) !== String(selfId));
}

/** Add `noteId` to the `links` of any note whose body references `[[title]]`. */
async function backfillIncomingLinks(userId, noteId, title) {
  const rx = new RegExp(
    `\\[\\[\\s*${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*(\\||\\]\\])`,
    "i"
  );
  await Note.updateMany(
    { user: userId, _id: { $ne: noteId }, body: rx, links: { $ne: noteId } },
    { $addToSet: { links: noteId } }
  );
}

async function create(userId, data) {
  const body = data.body || "";
  const note = await Note.create({
    ...data,
    user: userId,
    excerpt: deriveExcerpt(body),
    links: await resolveLinks(userId, body),
  });
  await backfillIncomingLinks(userId, note._id, note.title);
  await activity.record({
    user: userId,
    type: "note.created",
    entityType: "Note",
    entityId: note._id,
    title: note.title,
  });
  return note;
}

async function update(userId, id, data) {
  const note = await base.getById(userId, id);
  Object.assign(note, data);
  if (data.body !== undefined) {
    note.excerpt = deriveExcerpt(data.body);
    note.links = await resolveLinks(userId, data.body, id);
  }
  await note.save();
  await activity.record({
    user: userId,
    type: "note.updated",
    entityType: "Note",
    entityId: note._id,
    title: note.title,
  });
  return note;
}

async function remove(userId, id) {
  const note = await base.getById(userId, id);
  await Note.updateMany({ user: userId, links: note._id }, { $pull: { links: note._id } });
  await note.deleteOne();
  return true;
}

/** Notes that link TO `id`. */
async function backlinks(userId, id) {
  await base.getById(userId, id); // ownership / existence guard
  return Note.find({ user: userId, links: id })
    .select("title excerpt folder updatedAt")
    .sort({ updatedAt: -1 })
    .lean();
}

/** Whole knowledge graph: { nodes, edges }. */
async function graph(userId) {
  const notes = await Note.find({ user: userId, archived: false })
    .select("title folder tags links")
    .lean();
  const ids = new Set(notes.map((n) => String(n._id)));
  const nodes = notes.map((n) => ({
    id: String(n._id),
    title: n.title,
    folder: n.folder || "",
    tags: n.tags || [],
    degree: 0,
  }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges = [];
  for (const n of notes) {
    for (const target of n.links || []) {
      const t = String(target);
      if (!ids.has(t)) continue;
      edges.push({ source: String(n._id), target: t });
      byId.get(String(n._id)).degree += 1;
      byId.get(t).degree += 1;
    }
  }
  return { nodes, edges };
}

/** Folder list with note counts (unfiled bucket keyed ""). */
async function folders(userId) {
  const mongoose = require("mongoose");
  const rows = await Note.aggregate([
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

/**
 * "Ask my knowledge" — phase-10 stub. Real retrieval-augmented answering lands
 * with the AI agent system (phase 20). For now: keyword search over notes and a
 * canned response listing the strongest matches as sources.
 */
async function ask(userId, question) {
  const term = String(question || "").trim();
  const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const matches = await Note.find({
    user: userId,
    archived: false,
    $or: [{ title: rx }, { body: rx }, { tags: rx }],
  })
    .select("title excerpt folder")
    .sort({ updatedAt: -1 })
    .limit(5)
    .lean();

  const sources = matches.map((m) => ({
    id: String(m._id),
    title: m.title,
    excerpt: m.excerpt,
    folder: m.folder || "",
  }));

  const aiService = require("./ai.service");
  let answer;
  let pending = false;
  if (matches.length && (await aiService.hasKey(userId))) {
    const bodies = await Note.find({ _id: { $in: matches.map((m) => m._id) } })
      .select("title body")
      .lean();
    const { text } = await aiService.complete({
      system:
        "Answer the question using ONLY the provided notes. Cite the note titles you used. If they don't cover it, say so.",
      prompt:
        `Question: ${term}\n\nNotes:\n` +
        bodies.map((b) => `## ${b.title}\n${String(b.body).slice(0, 2000)}`).join("\n\n"),
      maxTokens: 900,
      userId,
    });
    answer = text;
  } else {
    answer = matches.length
      ? `Found ${matches.length} note${matches.length === 1 ? "" : "s"} mentioning “${term}”. Set AI_API_KEY for a generated answer; the most relevant notes are below.`
      : `No notes mention “${term}” yet.`;
    pending = true;
  }

  return { question: term, answer, sources, pending };
}

module.exports = {
  ...base,
  create,
  update,
  remove,
  backlinks,
  graph,
  folders,
  ask,
};
