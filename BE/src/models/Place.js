"use strict";

const mongoose = require("mongoose");

const { Schema } = mongoose;

const PLACE_KINDS = ["trip", "food", "cafe", "place", "activity", "stay"];
const PLACE_STATUS = ["wishlist", "planned", "visited"];
const VISIBILITY = ["private", "connections", "public"];

const checklistSchema = new Schema(
  { text: { type: String, trim: true, required: true }, done: { type: Boolean, default: false } },
  { _id: true }
);

/**
 * Explore: a trip you're planning, a food spot or cafe to try, a place to see.
 * Trips carry dates, a budget and a packing/plan checklist; food spots carry
 * a cuisine and what to order. `visibility` shares it with other users.
 */
const placeSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: PLACE_KINDS, required: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    city: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    mapsUrl: { type: String, trim: true, default: "" },
    cover: { type: String, default: "" },
    status: { type: String, enum: PLACE_STATUS, default: "wishlist" },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    visitedAt: { type: Date, default: null },
    budget: { type: Number, min: 0, default: 0 },
    spent: { type: Number, min: 0, default: 0 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    cuisine: { type: String, trim: true, default: "" },
    mustTry: { type: String, trim: true, default: "" },
    notes: { type: String, default: "", maxlength: 5000 },
    tags: { type: [String], default: [] },
    checklist: { type: [checklistSchema], default: [] },
    favorite: { type: Boolean, default: false },
    visibility: { type: String, enum: VISIBILITY, default: "private" },
    likes: { type: [{ type: Schema.Types.ObjectId, ref: "User" }], default: [] },
    savedFrom: { type: Schema.Types.ObjectId, ref: "Place", default: null },
  },
  { timestamps: true }
);

placeSchema.index({ user: 1, kind: 1, status: 1 });
placeSchema.index({ visibility: 1, updatedAt: -1 });
placeSchema.index({ title: "text", city: "text", country: "text", notes: "text" });

placeSchema.set("toJSON", {
  virtuals: true,
  transform(_d, r) {
    r.id = r._id;
    r.likeCount = Array.isArray(r.likes) ? r.likes.length : 0;
    delete r.likes;
    delete r._id;
    delete r.__v;
    return r;
  },
});

const Place = mongoose.model("Place", placeSchema);
module.exports = Place;
module.exports.PLACE_KINDS = PLACE_KINDS;
module.exports.PLACE_STATUS = PLACE_STATUS;
