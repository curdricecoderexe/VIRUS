"use strict";

const mongoose = require("mongoose");
const { TRANSACTION_KIND } = require("../constants");

const { Schema } = mongoose;

/**
 * One money movement. `kind` splits income vs expense — the `/api/finance/income`
 * and `/expense` routes are thin filters over this one collection.
 */
const transactionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: TRANSACTION_KIND, required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR", uppercase: true, trim: true },
    date: { type: Date, default: Date.now, index: true },
    category: { type: Schema.Types.ObjectId, ref: "Category" },
    notes: { type: String, default: "" },

    merchant: { type: String, default: "" }, // expense
    source: { type: String, default: "" }, // income
    paymentMethod: { type: String, default: "" }, // expense

    tags: [{ type: String, trim: true }],
    recurringId: { type: Schema.Types.ObjectId, ref: "RecurringTransaction", default: null },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, kind: 1, date: -1 });
transactionSchema.index({ user: 1, category: 1 });
transactionSchema.index({ merchant: "text", source: "text", notes: "text" });

transactionSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("Transaction", transactionSchema);
