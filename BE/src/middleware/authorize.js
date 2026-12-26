"use strict";

const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

/**
 * Role gate. `owner` implicitly satisfies every check.
 *   router.use(requireRole("admin"))
 */
function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (req.user.role === "owner" || roles.includes(req.user.role)) return next();
    next(ApiError.forbidden("Insufficient role"));
  };
}

/**
 * Ownership gate. Loads the document and checks `doc.user === req.user.id`
 * (owner role bypasses). On success attaches req.resource for the controller.
 *
 *   router.get("/:id", requireOwnership(Project), controller.getOne)
 *
 * @param {import('mongoose').Model} Model
 * @param {object} [opts]
 * @param {string} [opts.param="id"]     route param holding the doc id
 * @param {string} [opts.userField="user"] field on the doc holding the owner id
 * @param {string} [opts.attachAs="resource"]
 */
function requireOwnership(Model, opts = {}) {
  const {
    param = "id",
    userField = "user",
    attachAs = "resource",
  } = opts;

  return asyncHandler(async (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());

    const doc = await Model.findById(req.params[param]);
    if (!doc) return next(ApiError.notFound());

    const ownerId = doc[userField] ? String(doc[userField]) : null;
    if (req.user.role !== "owner" && ownerId !== req.user.id) {
      // Don't leak existence to non-owners.
      return next(ApiError.notFound());
    }

    req[attachAs] = doc;
    next();
  });
}

/**
 * Scope helper for list/create controllers: returns the base filter that
 * restricts a query to the current user.
 */
function ownScope(req) {
  return { user: req.user.id };
}

module.exports = { requireRole, requireOwnership, ownScope };
