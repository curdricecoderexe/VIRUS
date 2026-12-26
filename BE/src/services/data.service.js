"use strict";

const mongoose = require("mongoose");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

/**
 * Full-account data portability.
 *
 * Export walks every user-owned collection and emits a single JSON archive.
 * The vault (VaultItem / VaultKey) is EXCLUDED by default; passing
 * `includeVault: "encrypted"` includes the raw ciphertext blobs only — they
 * stay useless without the passphrase.
 *
 * Import is a conservative additive merge for a safe whitelist of content
 * collections: it never deletes, never touches auth/security state, and skips
 * anything that collides on a natural key.
 */

// Collections included in a normal export (model name → is user-scoped by `user`).
const EXPORT_MODELS = [
  "Profile", "Skill", "Experience", "Education", "Achievement",
  "Project", "Task", "Milestone",
  "Habit", "HabitEntry",
  "Note", "File",
  "CalendarEvent", "Reminder",
  "Transaction", "Budget", "RecurringTransaction",
  "Bookmark", "Contact", "Interaction",
  "Prompt", "PromptVersion",
  "Category", "ActivityLog", "Notification",
  "Agent", "AgentExecution",
  "Integration", "EmailThread", "LinkedinProfile", "LinkedinItem",
];

const VAULT_MODELS = ["VaultItem", "VaultKey"];

// Import targets: model → fields used to detect an existing duplicate.
const IMPORT_WHITELIST = {
  Note: ["title"],
  Bookmark: ["url"],
  Prompt: ["title"],
  Task: ["title"],
  Contact: ["name"],
  Category: ["kind", "name"],
};

function model(name) {
  return mongoose.models[name] || require(`../models/${name}`);
}

async function exportArchive(userId, { includeVault } = {}) {
  const user = await User.findById(userId).lean();
  if (!user) throw ApiError.unauthorized();

  const models = [...EXPORT_MODELS];
  if (includeVault === "encrypted") models.push(...VAULT_MODELS);

  const collections = {};
  let totalDocs = 0;

  for (const name of models) {
    try {
      // .lean() keeps the raw stored shape — this is a byte-for-byte backup, not
      // an API view. `select: false` blobs (the encrypted vault) must be asked
      // for explicitly.
      let q = model(name).find({ user: userId });
      if (VAULT_MODELS.includes(name)) q = q.select("+secret +notesEnc +wrappedDek +check");
      const docs = await q.lean();
      collections[name] = docs;
      totalDocs += docs.length;
    } catch (err) {
      logger.warn({ err, model: name }, "data export: collection skipped");
    }
  }

  return {
    meta: {
      app: "PersonalOS",
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      userId: String(userId),
      includesVault: includeVault === "encrypted",
      totalDocuments: totalDocs,
    },
    account: {
      email: user.email,
      name: user.name,
      handle: user.handle || null,
      preferences: user.preferences,
      aiSettings: user.aiSettings,
      createdAt: user.createdAt,
    },
    collections,
  };
}

async function importArchive(userId, archive) {
  if (!archive || typeof archive !== "object" || !archive.collections) {
    throw ApiError.badRequest("Not a PersonalOS export archive");
  }

  const report = {};
  for (const [name, fields] of Object.entries(IMPORT_WHITELIST)) {
    const incoming = Array.isArray(archive.collections[name])
      ? archive.collections[name]
      : [];
    if (!incoming.length) continue;

    const Model = model(name);
    let inserted = 0;
    let skipped = 0;

    for (const raw of incoming) {
      const doc = sanitize(raw);
      const dupQuery = { user: userId };
      for (const f of fields) dupQuery[f] = doc[f];
      // eslint-disable-next-line no-await-in-loop
      const exists = await Model.exists(dupQuery);
      if (exists) {
        skipped += 1;
        continue;
      }
      try {
        // eslint-disable-next-line no-await-in-loop
        await Model.create({ ...doc, user: userId });
        inserted += 1;
      } catch (err) {
        logger.warn({ err, model: name }, "data import: doc rejected");
        skipped += 1;
      }
    }
    report[name] = { inserted, skipped };
  }

  return { imported: report };
}

/** Drop identity/ownership/audit fields so a create() re-mints them. */
function sanitize(raw) {
  const doc = { ...raw };
  delete doc._id;
  delete doc.id;
  delete doc.__v;
  delete doc.user;
  delete doc.createdAt;
  delete doc.updatedAt;
  return doc;
}

module.exports = { exportArchive, importArchive, EXPORT_MODELS };
