"use strict";

const logger = require("../utils/logger");

/**
 * Unified global search.
 *
 * Each resource module registers a searcher: an async fn
 *   (ctx, term, limit) => [{ id, type, title, subtitle?, url, score? }]
 * As feature phases land they call `register("notes", fn)` at module load.
 * Until then the type is simply absent from results — the endpoint shape and
 * the command palette don't change.
 */

const SEARCHABLE_TYPES = [
  "projects",
  "tasks",
  "notes",
  "files",
  "bookmarks",
  "contacts",
  "interactions",
  "prompts",
  "events",
];

const registry = new Map();

function register(type, fn) {
  if (!SEARCHABLE_TYPES.includes(type)) {
    throw new Error(`search: unknown type "${type}"`);
  }
  registry.set(type, fn);
}

/**
 * @param {object} user   authed user ({ id, ... })
 * @param {object} opts
 * @param {string} opts.q
 * @param {string[]} [opts.types]  restrict to these types
 * @param {number} [opts.limit=8]  max results per type
 * @returns {Promise<{ query, groups: Array<{ type, items }>, total }>}
 */
async function search(user, { q, types, limit = 8 } = {}) {
  const term = String(q || "").trim();
  if (term.length < 2) {
    return { query: term, groups: [], total: 0 };
  }

  const wanted = (types?.length ? types : SEARCHABLE_TYPES).filter((t) =>
    registry.has(t)
  );

  const ctx = { user, userId: String(user.id || user._id) };
  const settled = await Promise.allSettled(
    wanted.map(async (type) => {
      const items = await registry.get(type)(ctx, term, limit);
      return { type, items: (items || []).slice(0, limit) };
    })
  );

  const groups = [];
  let total = 0;
  settled.forEach((r, i) => {
    if (r.status === "fulfilled") {
      if (r.value.items.length) {
        groups.push(r.value);
        total += r.value.items.length;
      }
    } else {
      logger.warn({ err: r.reason, type: wanted[i] }, "search provider failed");
    }
  });

  // Order groups by their best single hit so the strongest match surfaces first.
  groups.sort((a, b) => bestScore(b.items) - bestScore(a.items));

  return { query: term, groups, total };
}

function bestScore(items) {
  return items.reduce((m, it) => Math.max(m, it.score ?? 0), 0);
}

/** Simple relevance score helper for registered searchers to reuse. */
function scoreMatch(term, ...fields) {
  const t = term.toLowerCase();
  let score = 0;
  for (const f of fields) {
    if (!f) continue;
    const v = String(f).toLowerCase();
    if (v === t) score += 100;
    else if (v.startsWith(t)) score += 60;
    else if (v.includes(t)) score += 30;
  }
  return score;
}

module.exports = {
  SEARCHABLE_TYPES,
  register,
  search,
  scoreMatch,
  _registry: registry, // for tests
};
