"use strict";

const mongoose = require("mongoose");
const { STORAGE_DRIVERS } = require("../constants");

const { Schema } = mongoose;

/**
 * Metadata for one stored file. The bytes live in the storage driver
 * (`storage.key`); Mongo only ever holds the pointer + metadata.
 */
const fileSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true }, // display name (editable)
    originalName: { type: String, default: "" },
    mime: { type: String, default: "application/octet-stream" },
    ext: { type: String, default: "" },
    size: { type: Number, default: 0 },
    checksum: { type: String, default: "" }, // sha256 hex

    storage: {
      driver: { type: String, enum: STORAGE_DRIVERS, default: "local" },
      key: { type: String, required: true },
      bucket: { type: String, default: "" },
    },
    previewKey: { type: String, default: "" }, // reserved (phase 22 thumbnails)

    folder: { type: String, trim: true, default: "" },
    tags: [{ type: String, trim: true }],
    archived: { type: Boolean, default: false },
    // Public files (portfolio images) are served without auth at
    // GET /api/files/public/:id. Only raster images may be public.
    public: { type: Boolean, default: false },

    linkedProjects: [{ type: Schema.Types.ObjectId, ref: "Project" }],
    linkedNotes: [{ type: Schema.Types.ObjectId, ref: "Note" }],
  },
  { timestamps: true }
);

fileSchema.index({ user: 1, folder: 1 });
fileSchema.index({ user: 1, archived: 1 });
fileSchema.index({ name: "text", originalName: "text" });

fileSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    delete r.storage; // never expose the storage pointer to clients
    return r;
  },
});

module.exports = mongoose.model("File", fileSchema);
