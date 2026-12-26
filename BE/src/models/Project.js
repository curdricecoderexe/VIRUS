"use strict";

const mongoose = require("mongoose");
const { PROJECT_STATUS, PRIORITY } = require("../constants");

const { Schema } = mongoose;

/**
 * Shared by Portfolio (phase 6 — public showcase) and Project Management
 * (phase 7 — tasks, milestones, board, analytics). Phase 6 uses name,
 * description, technologies, links, images, status, dates, featured, public.
 */
const projectSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, trim: true, lowercase: true },
    description: { type: String, default: "" },
    status: { type: String, enum: PROJECT_STATUS, default: "ACTIVE" },
    priority: { type: String, enum: PRIORITY, default: "MEDIUM" },

    startDate: { type: Date },
    endDate: { type: Date },
    deadline: { type: Date }, // phase 7

    progress: { type: Number, min: 0, max: 100, default: 0 }, // phase 7: derived
    technologies: [{ type: String, trim: true }],
    repoUrl: { type: String, trim: true, default: "" },
    deployUrl: { type: String, trim: true, default: "" },
    images: [{ type: String, trim: true }],
    notes: { type: String, default: "" },

    featured: { type: Boolean, default: false },
    public: { type: Boolean, default: false },
    color: { type: String, default: "#4f8cff" },
    order: { type: Number, default: 0 },

    // phase 7
    linkedNotes: [{ type: Schema.Types.ObjectId, ref: "Note" }],
    files: [{ type: Schema.Types.ObjectId, ref: "File" }],
  },
  { timestamps: true }
);

projectSchema.index({ user: 1, status: 1 });
projectSchema.index({ user: 1, featured: 1, order: 1 });
projectSchema.index({ user: 1, public: 1 });
projectSchema.index({ name: "text", description: "text" });

projectSchema.pre("save", function slugify() {
  if (this.isModified("name") || !this.slug) {
    this.slug = String(this.name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
  }
});

projectSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Project", projectSchema);
