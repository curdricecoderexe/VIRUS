"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

const bookmarkSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    url: { type: String, required: true, trim: true },
    title: { type: String, default: "", trim: true },
    description: { type: String, default: "" },
    notes: { type: String, default: "" },

    category: { type: Schema.Types.ObjectId, ref: "Category" },
    folder: { type: String, trim: true, default: "" },
    tags: [{ type: String, trim: true }],
    favorite: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },

    favicon: { type: String, default: "" },
    siteName: { type: String, default: "" },
    aiSummary: {
      text: { type: String, default: "" },
      generatedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

bookmarkSchema.index({ user: 1, archived: 1 });
bookmarkSchema.index({ user: 1, folder: 1 });
bookmarkSchema.index({ user: 1, tags: 1 });
bookmarkSchema.index({ title: "text", description: "text", url: "text" });

bookmarkSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Bookmark", bookmarkSchema);
