"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created, noContent } = require("../utils/ApiResponse");
const fileService = require("../services/file.service");
const { crudController } = require("../utils/crud");

const crud = crudController(fileService, { key: "file" });

const upload = asyncHandler(async (req, res) => {
  const doc = await fileService.upload(req.user.id, req.file, req.body);
  return created(res, { file: doc }, "File uploaded");
});

const update = asyncHandler(async (req, res) => {
  const doc = await fileService.update(req.user.id, req.params.id, req.body);
  return ok(res, { file: doc }, "File updated");
});

const archive = asyncHandler(async (req, res) => {
  const doc = await fileService.setArchived(
    req.user.id,
    req.params.id,
    req.body.archived !== false
  );
  return ok(res, { file: doc }, "File archived");
});

const remove = asyncHandler(async (req, res) => {
  await fileService.remove(req.user.id, req.params.id);
  return noContent(res);
});

function pipe(res, doc, stream, disposition) {
  res.setHeader("Content-Type", doc.mime);
  res.setHeader("Content-Length", doc.size);
  res.setHeader(
    "Content-Disposition",
    `${disposition}; filename="${encodeURIComponent(doc.originalName || doc.name)}"`
  );
  res.setHeader("Cache-Control", "private, max-age=0");
  stream.on("error", () => res.destroy());
  stream.pipe(res);
}

const download = asyncHandler(async (req, res) => {
  const { doc, stream } = await fileService.openStream(req.user.id, req.params.id);
  pipe(res, doc, stream, "attachment");
});

const preview = asyncHandler(async (req, res) => {
  const { doc, stream } = await fileService.openStream(req.user.id, req.params.id);
  if (!fileService.isPreviewable(doc.mime)) {
    stream.destroy();
    return res.status(415).json({
      success: false,
      message: "No inline preview for this file type",
      code: "NO_PREVIEW",
    });
  }
  return pipe(res, doc, stream, "inline");
});

/** Public, cacheable image bytes for portfolio pages. No auth. */
const publicImage = asyncHandler(async (req, res) => {
  const { doc, stream } = await fileService.openPublicStream(req.params.id);
  res.setHeader("Content-Type", doc.mime);
  res.setHeader("Content-Length", doc.size);
  res.setHeader("Content-Disposition", "inline");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
  res.setHeader("X-Content-Type-Options", "nosniff");
  stream.on("error", () => res.destroy());
  stream.pipe(res);
});

const folders = asyncHandler(async (req, res) => {
  const [items, usage] = await Promise.all([
    fileService.folders(req.user.id),
    fileService.usage(req.user.id),
  ]);
  return ok(res, { folders: items, usage }, "Folders");
});

module.exports = { ...crud, upload, update, archive, remove, download, preview, publicImage, folders };
