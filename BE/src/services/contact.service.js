"use strict";

const Contact = require("../models/Contact");
const Interaction = require("../models/Interaction");
const Project = require("../models/Project");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const { crudService } = require("../utils/crud");
const { paginatedList } = require("../utils/query");

// ── Contacts ─────────────────────────────────────────────
const contactBase = crudService(Contact, {
  searchFields: ["name", "company", "role", "email"],
  allowedFilters: { tag: { field: "tags", array: true } },
  defaultSort: "-lastInteractionAt",
  activity: { create: "contact.added" },
  titleField: "name",
});

async function getContact(userId, id) {
  const contact = await contactBase.getById(userId, id);
  const interactions = await Interaction.find({ user: userId, contact: id })
    .sort({ date: -1 })
    .limit(50)
    .lean();
  return { contact, interactions };
}

async function removeContact(userId, id) {
  const contact = await contactBase.getById(userId, id);
  await Interaction.deleteMany({ user: userId, contact: id });
  await contact.deleteOne();
  return true;
}

// ── Interactions ─────────────────────────────────────────
async function assertContact(userId, contactId) {
  const c = await Contact.findOne({ _id: contactId, user: userId }).select("_id");
  if (!c) throw ApiError.badRequest("Unknown contact");
}

async function recomputeLastInteraction(userId, contactId) {
  const latest = await Interaction.findOne({ user: userId, contact: contactId })
    .sort({ date: -1 })
    .select("date");
  await Contact.updateOne(
    { _id: contactId, user: userId },
    { $set: { lastInteractionAt: latest?.date || null } }
  );
}

async function listInteractions(userId, query = {}) {
  const filter = {};
  if (query.contact) filter.contact = query.contact;
  if (query.type) filter.type = query.type;
  if (query.from || query.to) {
    filter.date = {};
    if (query.from) filter.date.$gte = new Date(query.from);
    if (query.to) filter.date.$lte = new Date(query.to);
  }
  if (query.followUp === "open") {
    filter.followUpDate = { $ne: null };
    filter.followUpDone = false;
  }
  if (query.followUp === "due") {
    filter.followUpDate = { $ne: null, $lte: new Date() };
    filter.followUpDone = false;
  }
  return paginatedList(Interaction, {
    baseFilter: { user: userId, ...filter },
    query,
    searchFields: ["purpose", "notes", "outcome"],
    defaultSort: "-date",
    populate: { path: "contact", select: "name company" },
  });
}

async function createInteraction(userId, data) {
  await assertContact(userId, data.contact);
  if (data.project) {
    const owns = await Project.exists({ _id: data.project, user: userId });
    if (!owns) throw ApiError.badRequest("Unknown project");
  }
  const it = await Interaction.create({ ...data, user: userId });
  await recomputeLastInteraction(userId, it.contact);
  await activity.record({
    user: userId,
    type: "interaction.logged",
    entityType: "Interaction",
    entityId: it._id,
    title: `${it.type} · ${it.purpose || "logged"}`,
    meta: { contact: String(it.contact) },
  });
  return it.populate({ path: "contact", select: "name company" });
}

async function updateInteraction(userId, id, data) {
  const it = await Interaction.findOne({ _id: id, user: userId });
  if (!it) throw ApiError.notFound("Interaction not found");
  const prevContact = String(it.contact);
  Object.assign(it, data);
  await it.save();
  await recomputeLastInteraction(userId, it.contact);
  if (prevContact !== String(it.contact)) await recomputeLastInteraction(userId, prevContact);
  return it.populate({ path: "contact", select: "name company" });
}

async function removeInteraction(userId, id) {
  const it = await Interaction.findOne({ _id: id, user: userId });
  if (!it) throw ApiError.notFound("Interaction not found");
  const contactId = it.contact;
  await it.deleteOne();
  await recomputeLastInteraction(userId, contactId);
  return true;
}

/** Chronological interaction feed + pending follow-ups. */
async function timeline(userId, { limit = 60 } = {}) {
  const [items, followUps] = await Promise.all([
    Interaction.find({ user: userId })
      .sort({ date: -1 })
      .limit(limit)
      .populate({ path: "contact", select: "name company" })
      .lean(),
    Interaction.find({ user: userId, followUpDate: { $ne: null }, followUpDone: false })
      .sort({ followUpDate: 1 })
      .limit(20)
      .populate({ path: "contact", select: "name company" })
      .lean(),
  ]);
  return { items, followUps };
}

module.exports = {
  ...contactBase,
  getContact,
  removeContact,
  listInteractions,
  createInteraction,
  updateInteraction,
  removeInteraction,
  timeline,
};
