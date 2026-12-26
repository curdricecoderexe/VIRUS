"use strict";

/**
 * Shared list-query helper reused by every resource module.
 *
 * Turns a validated query object into a paginated Mongoose result:
 *   const { items, meta } = await paginatedList(Task, {
 *     baseFilter: { user: req.user.id },
 *     query: req.validatedQuery,
 *     searchFields: ["title", "description"],
 *     allowedFilters: { status: String, project: "ObjectId", tag: { field: "tags" } },
 *     defaultSort: "-createdAt",
 *   });
 */
async function paginatedList(Model, opts = {}) {
  const {
    baseFilter = {},
    query = {},
    searchFields = [],
    allowedFilters = {},
    defaultSort = "-createdAt",
    populate,
    lean = false,
    select,
  } = opts;

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = { ...baseFilter };

  // Whitelisted equality / membership filters.
  for (const [key, spec] of Object.entries(allowedFilters)) {
    const raw = query[key];
    if (raw === undefined || raw === "" || raw === null) continue;
    const field = typeof spec === "object" ? spec.field || key : key;
    if (typeof spec === "object" && spec.array) {
      filter[field] = { $in: String(raw).split(",").map((s) => s.trim()) };
    } else if (raw === "true" || raw === "false") {
      filter[field] = raw === "true";
    } else {
      filter[field] = raw;
    }
  }

  // Free-text search over the given fields (escaped, case-insensitive).
  const term = (query.q || "").trim();
  if (term && searchFields.length) {
    const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = searchFields.map((f) => ({ [f]: rx }));
  }

  // Sort: "?sort=field&order=asc" or a "-field" default.
  let sort = defaultSort;
  if (query.sort) {
    const dir = query.order === "asc" ? "" : "-";
    sort = `${query.order === "asc" ? "" : dir}${query.sort}`;
    if (query.order === "asc") sort = query.sort;
  }

  let q = Model.find(filter).sort(sort).skip(skip).limit(limit);
  if (populate) q = q.populate(populate);
  if (select) q = q.select(select);
  if (lean) q = q.lean();

  const [items, total] = await Promise.all([q, Model.countDocuments(filter)]);

  return {
    items,
    meta: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  };
}

module.exports = { paginatedList };
