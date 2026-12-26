"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

/**
 * A markdown note in the personal knowledge base. `links` (outgoing wiki-links)
 * is derived from the body on every save by `note.service` — `[[Title]]` refs
 * resolved to owned notes. Incoming backlinks are queried, not stored.
 */
const noteSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, default: "" }, // markdown
    excerpt: { type: String, default: "" }, // derived, plain-text preview
    folder: { type: String, trim: true, default: "" }, // "" = unfiled
    tags: [{ type: String, trim: true }],
    favorite: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },

    links: [{ type: Schema.Types.ObjectId, ref: "Note" }], // outgoing [[wiki-links]]
    projects: [{ type: Schema.Types.ObjectId, ref: "Project" }],
    bookmarks: [{ type: Schema.Types.ObjectId, ref: "Bookmark" }], // phase 14
    files: [{ type: Schema.Types.ObjectId, ref: "File" }], // phase 11
  },
  { timestamps: true }
);

noteSchema.index({ user: 1, archived: 1 });
noteSchema.index({ user: 1, folder: 1 });
noteSchema.index({ user: 1, tags: 1 });
noteSchema.index({ user: 1, links: 1 });
noteSchema.index({ title: "text", body: "text" });

noteSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Note", noteSchema);
