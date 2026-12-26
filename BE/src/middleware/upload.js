"use strict";

const multer = require("multer");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");

const multipart = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
});

/** `upload.single(field)` with Multer errors mapped to ApiError. */
function single(field) {
  const handler = multipart.single(field);
  return (req, res, next) =>
    handler(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        const msg =
          err.code === "LIMIT_FILE_SIZE"
            ? `File exceeds the ${env.MAX_UPLOAD_MB} MB limit`
            : `Upload error: ${err.message}`;
        return next(ApiError.badRequest(msg));
      }
      return next(err);
    });
}

module.exports = { single };
