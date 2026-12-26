"use strict";

const logger = require("../utils/logger");
const ActivityLog = require("../models/ActivityLog");
const { paginatedList } = require("../utils/query");

/**
 * Central activity recorder. Every domain service calls `record()` on
 * meaningful mutations; it powers the activity timeline and analytics.
 *
 * Activity logging must never break the primary operation — failures are
 * swallowed and logged.
 *
 * @param {object} entry
 * @param {string} entry.user      owner id
 * @param {string} entry.type      one of constants.ACTIVITY_TYPES
 * @param {string} [entry.entityType]
 * @param {string} [entry.entityId]
 * @param {string} [entry.title]
 * @param {object} [entry.meta]
 */
async function record(entry) {
  try {
    await ActivityLog.create({
      user: entry.user,
      type: entry.type,
      entityType: entry.entityType,
      entityId: entry.entityId,
      title: entry.title || "",
      meta: entry.meta || {},
      at: entry.at || new Date(),
    });
  } catch (err) {
    logger.warn({ err, type: entry?.type }, "activity.record failed");
  }
}

/** Paginated timeline for a user, filterable by type and date range. */
async function list(userId, query = {}) {
  const baseFilter = { user: userId };
  if (query.type) baseFilter.type = query.type;
  if (query.from || query.to) {
    baseFilter.at = {};
    if (query.from) baseFilter.at.$gte = new Date(query.from);
    if (query.to) baseFilter.at.$lte = new Date(query.to);
  }
  return paginatedList(ActivityLog, {
    baseFilter,
    query,
    defaultSort: "-at",
  });
}

/** Recent activity for the dashboard / entity detail views. */
async function recent(userId, limit = 10, filter = {}) {
  return ActivityLog.find({ user: userId, ...filter })
    .sort({ at: -1 })
    .limit(limit)
    .lean();
}

module.exports = { record, list, recent };
