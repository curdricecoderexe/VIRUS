"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

const contactSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    company: { type: String, default: "", trim: true },
    role: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true, lowercase: true },
    phone: { type: String, default: "", trim: true },
    linkedinUrl: { type: String, default: "", trim: true },
    tags: [{ type: String, trim: true }],
    notes: { type: String, default: "" },
    lastInteractionAt: { type: Date, default: null },
  },
  { timestamps: true }
);

contactSchema.index({ user: 1, lastInteractionAt: -1 });
contactSchema.index({ name: "text", company: "text" });

contactSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Contact", contactSchema);
