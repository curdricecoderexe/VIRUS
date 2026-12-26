"use strict";

const mongoose = require("mongoose");
const { BUDGET_PERIOD } = require("../constants");

const { Schema } = mongoose;

const budgetSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    period: { type: String, enum: BUDGET_PERIOD, default: "monthly" },
    amount: { type: Number, required: true, min: 0 },
    startDate: { type: Date, default: Date.now },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

budgetSchema.index({ user: 1, category: 1, period: 1 }, { unique: true });

budgetSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Budget", budgetSchema);
