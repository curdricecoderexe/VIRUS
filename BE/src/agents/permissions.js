"use strict";

/**
 * AI agent permission scopes. An agent declares the scopes it needs; the user
 * grants a subset per agent in Settings → AI. BaseAgent enforces
 * (agent.permissions ⊆ granted) before any context is built.
 *
 * There is deliberately NO vault scope: password-vault data is never reachable
 * by an agent, by any grant.
 */
const PERMISSIONS = Object.freeze({
  READ_NOTES: "READ_NOTES",
  READ_PROJECTS: "READ_PROJECTS",
  READ_HABITS: "READ_HABITS",
  READ_FINANCE: "READ_FINANCE", // opt-in; off by default
  READ_CALENDAR: "READ_CALENDAR",
  READ_EMAIL: "READ_EMAIL",
  READ_PORTFOLIO: "READ_PORTFOLIO",
  READ_GOALS: "READ_GOALS",
  WRITE_TASKS: "WRITE_TASKS",
  WRITE_NOTES: "WRITE_NOTES",
  WRITE_REMINDERS: "WRITE_REMINDERS",
});

const ALL = Object.values(PERMISSIONS);

/** Scopes that require explicit user opt-in beyond a simple toggle. */
const OPT_IN = Object.freeze([PERMISSIONS.READ_FINANCE]);

/** Modules that must never be exposed to any agent, ever. */
const FORBIDDEN_MODULES = Object.freeze([
  "vault",
  "VaultItem",
  "VaultKey",
  "vaultSession",
  "Session",
]);

function isValid(scope) {
  return ALL.includes(scope);
}

module.exports = { PERMISSIONS, ALL, OPT_IN, FORBIDDEN_MODULES, isValid };
