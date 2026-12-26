"use strict";

const mongoose = require("mongoose");
const { CATEGORY_KIND } = require("../constants");

const { Schema } = mongoose;

/**
 * User-defined categories, scoped by `kind` (finance | bookmark | note |
 * prompt | calendar | generic). Shared by many feature modules.
 */
const categorySchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    kind: { type: String, enum: CATEGORY_KIND, required: true, default: "generic" },
    color: { type: String, default: "#8b909a" },
    icon: { type: String, default: "" },
    archived: { type: Boolean, default: false },
    system: { type: Boolean, default: false }, // seeded defaults
  },
  { timestamps: true }
);

categorySchema.index({ user: 1, kind: 1, name: 1 }, { unique: true });
categorySchema.index({ user: 1, kind: 1, archived: 1 });

categorySchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

/** Sensible starter categories per kind — created on first access. */
categorySchema.statics.DEFAULTS = {
  finance: [
    { name: "Salary", color: "#37c26b" },
    { name: "Freelance", color: "#4f8cff" },
    { name: "Groceries", color: "#e0a13a" },
    { name: "Rent", color: "#ef6b6b" },
    { name: "Utilities", color: "#8b909a" },
    { name: "Subscriptions", color: "#a855f7" },
    { name: "Transport", color: "#47c2ff" },
    { name: "Eating out", color: "#f97316" },
  ],
  bookmark: [
    { name: "Reading", color: "#4f8cff" },
    { name: "Tools", color: "#37c26b" },
    { name: "Reference", color: "#8b909a" },
    { name: "Inspiration", color: "#a855f7" },
  ],
  note: [
    { name: "Ideas", color: "#a855f7" },
    { name: "Learning", color: "#4f8cff" },
    { name: "Journal", color: "#37c26b" },
  ],
  prompt: [
    { name: "Coding", color: "#4f8cff" },
    { name: "Writing", color: "#a855f7" },
    { name: "Research", color: "#37c26b" },
  ],
  calendar: [
    { name: "Work", color: "#4f8cff" },
    { name: "Personal", color: "#37c26b" },
    { name: "Health", color: "#ef6b6b" },
  ],
  generic: [],
};

module.exports = mongoose.model("Category", categorySchema);
