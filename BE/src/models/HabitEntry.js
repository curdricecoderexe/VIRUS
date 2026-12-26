"use strict";

const mongoose = require("mongoose");
const { Schema } = mongoose;

/** One habit's status for one calendar day. `date` is a `YYYY-MM-DD` string. */
const habitEntrySchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    habit: { type: Schema.Types.ObjectId, ref: "Habit", required: true, index: true },
    date: { type: String, required: true }, // YYYY-MM-DD (owner-local calendar day)
    value: { type: Number, default: 0 }, // for count / minutes goals
    completed: { type: Boolean, default: true },
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

habitEntrySchema.index({ habit: 1, date: 1 }, { unique: true });
habitEntrySchema.index({ user: 1, date: 1 });

habitEntrySchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    delete r._id;
    delete r.__v;
    return r;
  },
});

module.exports = mongoose.model("HabitEntry", habitEntrySchema);
