"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

const achievementSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    issuer: { type: String, trim: true, default: "" },
    description: { type: String, default: "" },
    date: { type: Date },
    url: { type: String, trim: true, default: "" },
    certificateUrl: { type: String, trim: true, default: "" },
    public: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

achievementSchema.index({ user: 1, date: -1 });
achievementSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Achievement", achievementSchema);
