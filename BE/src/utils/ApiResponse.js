"use strict";

/**
 * Uniform success envelope: { success, message, data, meta }.
 * Usage: return ok(res, data, "Created", { status: 201 });
 */
function ok(res, data = null, message = "OK", opts = {}) {
  const { status = 200, meta } = opts;
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
}

function created(res, data, message = "Created", meta) {
  return ok(res, data, message, { status: 201, meta });
}

function noContent(res) {
  return res.status(204).end();
}

/** Build a pagination meta block from query + total. */
function paginate(query, total) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return {
    page,
    limit,
    total,
    pages: Math.ceil(total / limit) || 1,
    skip: (page - 1) * limit,
  };
}

module.exports = { ok, created, noContent, paginate };
