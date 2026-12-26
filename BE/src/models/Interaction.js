"use strict";

const mongoose = require("mongoose");
const { INTERACTION_TYPE } = require("../constants");

const { Schema } = mongoose;

const interactionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    contact: { type: Schema.Types.ObjectId, ref: "Contact", required: true, index: true },
    type: { type: String, enum: INTERACTION_TYPE, default: "CALL" },
    date: { type: Date, default: Date.now, index: true },
    purpose: { type: String, default: "" },
    notes: { type: String, default: "" },
    outcome: { type: String, default: "" },
    followUpDate: { type: Date, default: null, index: true },
    followUpDone: { type: Boolean, default: false },
    project: { type: Schema.Types.ObjectId, ref: "Project", default: null },
  },
  { timestamps: true }
);

interactionSchema.index({ user: 1, date: -1 });
interactionSchema.index({ user: 1, followUpDate: 1, followUpDone: 1 });
interactionSchema.index({ purpose: "text", notes: "text", outcome: "text" });

interactionSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Interaction", interactionSchema);
