"use strict";

const crypto = require("crypto");
const path = require("path");
const File = require("../models/File");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const logger = require("../utils/logger");
const { crudService } = require("../utils/crud");
const { getStorage } = require("../storage");

const base = crudService(File, {
  searchFields: ["name", "originalName"],
  allowedFilters: {
    folder: {},
    archived: {},
    tag: { field: "tags", array: true },
  },
  defaultSort: "-createdAt",
  titleField: "name",
});

const PREVIEWABLE = /^(image\/(png|jpe?g|gif|webp|svg\+xml|avif)|application\/pdf|text\/plain)$/i;

// Files that may be served publicly (no auth). Raster only: SVG can carry
// script, so it is never public. The declared MIME must match the magic bytes.
const PUBLIC_IMAGE_SIGNATURES = {
  "image/png": (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/gif": (b) => b.slice(0, 4).toString("ascii") === "GIF8",
  "image/webp": (b) =>
    b.slice(0, 4).toString("ascii") === "RIFF" && b.slice(8, 12).toString("ascii") === "WEBP",
  "image/avif": (b) => b.slice(4, 12).toString("ascii").startsWith("ftypavi"),
};

function assertPublicImage(fileBuf) {
  const mime = String(fileBuf.mimetype || "").toLowerCase().replace("image/jpg", "image/jpeg");
  const check = PUBLIC_IMAGE_SIGNATURES[mime];
  if (!check || !check(fileBuf.buffer)) {
    throw ApiError.badRequest("Public images must be PNG, JPEG, GIF, WebP or AVIF");
  }
  return mime;
}

async function upload(userId, fileBuf, meta = {}) {
  if (!fileBuf || !fileBuf.buffer?.length) throw ApiError.badRequest("No file received");
  const isPublic = meta.public === true;
  if (isPublic) fileBuf.mimetype = assertPublicImage(fileBuf);

  const storage = getStorage();
  const ext = path.extname(fileBuf.originalname || "").replace(".", "").toLowerCase();
  const key = `${userId}/${crypto.randomUUID()}${ext ? `.${ext}` : ""}`;
  const checksum = crypto.createHash("sha256").update(fileBuf.buffer).digest("hex");

  const stored = await storage.save(fileBuf.buffer, { key, mime: fileBuf.mimetype });

  const doc = await File.create({
    user: userId,
    name: meta.name || fileBuf.originalname || "Untitled",
    originalName: fileBuf.originalname || "",
    mime: fileBuf.mimetype || "application/octet-stream",
    ext,
    size: fileBuf.buffer.length,
    checksum,
    storage: { driver: storage.driverName, key: stored.key, bucket: stored.bucket || "" },
    folder: meta.folder || "",
    tags: meta.tags || [],
    public: isPublic,
  });

  await activity.record({
    user: userId,
    type: "file.uploaded",
    entityType: "File",
    entityId: doc._id,
    title: doc.name,
    meta: { size: doc.size, mime: doc.mime },
  });
  return doc;
}

async function update(userId, id, data) {
  const doc = await base.getById(userId, id);
  Object.assign(doc, data);
  await doc.save();
  return doc;
}

async function setArchived(userId, id, archived) {
  const doc = await base.getById(userId, id);
  doc.archived = archived;
  await doc.save();
  return doc;
}

async function remove(userId, id) {
  const doc = await base.getById(userId, id);
  try {
    await getStorage().remove(doc.storage.key);
  } catch (err) {
    logger.warn({ err, key: doc.storage.key }, "file bytes removal failed");
  }
  await doc.deleteOne();
  return true;
}

/** Returns { doc, stream } — caller sets headers and pipes. */
async function openStream(userId, id) {
  const doc = await base.getById(userId, id);
  const storage = getStorage();
  if (!(await storage.exists(doc.storage.key))) {
    throw ApiError.notFound("File bytes missing from storage");
  }
  return { doc, stream: storage.stream(doc.storage.key) };
}

/** Unauthenticated read of a file explicitly marked public. 404 otherwise. */
async function openPublicStream(id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound("File not found");
  const doc = await File.findOne({ _id: id, public: true, archived: false });
  if (!doc || !PUBLIC_IMAGE_SIGNATURES[doc.mime]) throw ApiError.notFound("File not found");
  const storage = getStorage();
  if (!(await storage.exists(doc.storage.key))) throw ApiError.notFound("File not found");
  return { doc, stream: storage.stream(doc.storage.key) };
}

function isPreviewable(mime) {
  return PREVIEWABLE.test(mime || "");
}

const mongoose = require("mongoose");
const oid = (id) => new mongoose.Types.ObjectId(String(id));

async function folders(userId) {
  const rows = await File.aggregate([
    { $match: { user: oid(userId) } },
    {
      $group: {
        _id: "$folder",
        count: { $sum: 1 },
        archived: { $sum: { $cond: ["$archived", 1, 0] } },
        bytes: { $sum: "$size" },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  return rows.map((r) => ({
    folder: r._id || "",
    count: r.count,
    archived: r.archived,
    bytes: r.bytes,
  }));
}

async function usage(userId) {
  const [row] = await File.aggregate([
    { $match: { user: oid(userId) } },
    { $group: { _id: null, count: { $sum: 1 }, bytes: { $sum: "$size" } } },
  ]);
  return { count: row?.count || 0, bytes: row?.bytes || 0 };
}

module.exports = {
  ...base,
  upload,
  update,
  setArchived,
  remove,
  openStream,
  openPublicStream,
  isPreviewable,
  folders,
  usage,
};
