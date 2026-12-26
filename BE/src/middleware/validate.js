"use strict";

const { ZodError } = require("zod");
const ApiError = require("../utils/ApiError");

/**
 * Build a validation middleware from a zod schema describing any of
 * { body, query, params }. Parsed (and coerced) values replace the originals
 * where writable — req.query is read-only in Express 5, so its cleaned copy is
 * exposed on req.validatedQuery.
 *
 *   router.post("/", validate({ body: createTaskSchema }), controller.create)
 */
function validate(shape) {
  return (req, _res, next) => {
    try {
      if (shape.params) req.params = shape.params.parse(req.params);
      if (shape.body) req.body = shape.body.parse(req.body);
      if (shape.query) {
        const parsed = shape.query.parse(req.query);
        req.validatedQuery = parsed;
      }
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const errors = err.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        }));
        return next(ApiError.validation(errors));
      }
      next(err);
    }
  };
}

module.exports = validate;
