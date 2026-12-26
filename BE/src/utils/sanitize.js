"use strict";

/**
 * Express-5-safe MongoDB operator-injection guard.
 *
 * express-mongo-sanitize mutates req.query, which is a read-only getter in
 * Express 5. This walks req.body / req.params / req.query in place, stripping
 * keys that start with "$" or contain ".", without reassigning the containers.
 */
function scrub(obj, onStrip) {
  if (!obj || typeof obj !== "object") return;
  for (const key of Object.keys(obj)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete obj[key];
      onStrip(key);
      continue;
    }
    const val = obj[key];
    if (val && typeof val === "object") scrub(val, onStrip);
  }
}

function mongoSanitize(req, _res, next) {
  let stripped = 0;
  const onStrip = () => {
    stripped += 1;
  };
  scrub(req.body, onStrip);
  scrub(req.params, onStrip);
  // req.query itself is read-only in Express 5 but its nested values are mutable;
  // scrub keys we can, and never trust query objects for operators downstream.
  try {
    scrub(req.query, onStrip);
  } catch {
    /* query is frozen — downstream code must not spread req.query into filters */
  }
  if (stripped > 0) {
    req.sanitized = stripped;
  }
  next();
}

module.exports = { mongoSanitize, scrub };
