"use strict";

const Contact = require("../models/Contact");
const Interaction = require("../models/Interaction");
const searchService = require("../services/search.service");

const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

searchService.register("contacts", async (ctx, term, limit) => {
  const rx = new RegExp(esc(term), "i");
  const rows = await Contact.find({
    user: ctx.userId,
    $or: [{ name: rx }, { company: rx }, { role: rx }, { email: rx }],
  })
    .select("name company role")
    .limit(limit)
    .lean();
  return rows.map((c) => ({
    id: String(c._id),
    type: "contacts",
    title: c.name,
    subtitle: [c.role, c.company].filter(Boolean).join(" · ") || "contact",
    url: "/calls",
    score: searchService.scoreMatch(term, c.name, c.company),
  }));
});

searchService.register("interactions", async (ctx, term, limit) => {
  const rx = new RegExp(esc(term), "i");
  const rows = await Interaction.find({
    user: ctx.userId,
    $or: [{ purpose: rx }, { notes: rx }, { outcome: rx }],
  })
    .select("type purpose date contact")
    .populate({ path: "contact", select: "name" })
    .limit(limit)
    .lean();
  return rows.map((i) => ({
    id: String(i._id),
    type: "interactions",
    title: i.purpose || `${i.type} with ${i.contact?.name || "contact"}`,
    subtitle: new Date(i.date).toLocaleDateString(),
    url: "/calls",
    score: searchService.scoreMatch(term, i.purpose, i.contact?.name),
  }));
});
