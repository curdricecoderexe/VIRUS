"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

const skillSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: "" },
    level: { type: Number, min: 1, max: 5, default: 3 },
    years: { type: Number, min: 0, default: 0 },
    projects: [{ type: Schema.Types.ObjectId, ref: "Project" }],
    public: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

skillSchema.index({ user: 1, order: 1 });
skillSchema.index({ user: 1, public: 1 });
skillSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Skill", skillSchema);
