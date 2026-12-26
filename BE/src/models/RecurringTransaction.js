"use strict";

const mongoose = require("mongoose");
const { TRANSACTION_KIND, RECURRENCE_FREQ } = require("../constants");

const { Schema } = mongoose;

/**
 * A template that produces `Transaction`s on a schedule. There is no background
 * job yet — `nextRunOn` in the past surfaces in the UI as "due", and the owner
 * (or `POST /recurring/:id/run`) materialises it.
 */
const recurringSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: TRANSACTION_KIND, required: true },
    label: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR", uppercase: true, trim: true },
    category: { type: Schema.Types.ObjectId, ref: "Category" },
    notes: { type: String, default: "" },
    merchant: { type: String, default: "" },
    source: { type: String, default: "" },
    paymentMethod: { type: String, default: "" },

    frequency: { type: String, enum: RECURRENCE_FREQ, default: "monthly" },
    interval: { type: Number, min: 1, default: 1 },
    nextRunOn: { type: Date, required: true, index: true },
    lastRunOn: { type: Date, default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

recurringSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("RecurringTransaction", recurringSchema);
