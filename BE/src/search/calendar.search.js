"use strict";

const CalendarEvent = require("../models/CalendarEvent");
const searchService = require("../services/search.service");

searchService.register("events", async (ctx, term, limit) => {
  const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const rows = await CalendarEvent.find({
    user: ctx.userId,
    $or: [{ title: rx }, { description: rx }, { location: rx }],
  })
    .select("title start location")
    .sort({ start: -1 })
    .limit(limit)
    .lean();

  return rows.map((e) => ({
    id: String(e._id),
    type: "events",
    title: e.title,
    subtitle: new Date(e.start).toLocaleDateString(),
    url: "/calendar",
    score: searchService.scoreMatch(term, e.title, e.location),
  }));
});
