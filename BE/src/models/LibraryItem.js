"use strict";

const mongoose = require("mongoose");

const { Schema } = mongoose;

const LIBRARY_KINDS = ["book", "novel", "movie", "series", "anime", "manga", "podcast", "game"];
const LIBRARY_STATUS = ["planned", "in_progress", "done", "dropped"];
const VISIBILITY = ["private", "connections", "public"];

/**
 * Something you read, watch or play. Progress is generic (pages, episodes,
 * chapters…) so one model fits books and anime alike. `visibility` decides
 * who else sees it in the community feed.
 */
const libraryItemSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: LIBRARY_KINDS, required: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    creator: { type: String, trim: true, default: "" }, // author / director / studio
    year: { type: Number, default: null },
    cover: { type: String, default: "" },
    status: { type: String, enum: LIBRARY_STATUS, default: "planned" },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    progress: { type: Number, min: 0, default: 0 },
    total: { type: Number, min: 0, default: 0 },
    unit: { type: String, trim: true, default: "" },
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
    review: { type: String, default: "", maxlength: 5000 },
    tags: { type: [String], default: [] },
    favorite: { type: Boolean, default: false },
    visibility: { type: String, enum: VISIBILITY, default: "private" },
    likes: { type: [{ type: Schema.Types.ObjectId, ref: "User" }], default: [] },
    savedFrom: { type: Schema.Types.ObjectId, ref: "LibraryItem", default: null },
  },
  { timestamps: true }
);

libraryItemSchema.index({ user: 1, kind: 1, status: 1 });
libraryItemSchema.index({ visibility: 1, updatedAt: -1 });
libraryItemSchema.index({ title: "text", creator: "text", review: "text" });

libraryItemSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    r.likeCount = Array.isArray(r.likes) ? r.likes.length : 0;
    delete r.likes;
    delete r._id;
    delete r.__v;
    return r;
  },
});

const LibraryItem = mongoose.model("LibraryItem", libraryItemSchema);
module.exports = LibraryItem;
module.exports.LIBRARY_KINDS = LIBRARY_KINDS;
module.exports.LIBRARY_STATUS = LIBRARY_STATUS;
module.exports.VISIBILITY = VISIBILITY;
