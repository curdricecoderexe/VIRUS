"use strict";

/**
 * Integration catalogue. Each entry's `impl` is a `BaseIntegration` subclass
 * (lazy-instantiated). `authKind` tells the service how `connect` works:
 *   - "oauth": returns a provider consent URL, completed by the callback
 *   - "token": the client supplies an API token / PAT directly
 *   - "manual": no API at all — a local tracker
 */
const GithubIntegration = require("./github.integration");
const GoogleIntegration = require("./google.integration");

const CATALOGUE = [
  {
    key: "gmail",
    displayName: "Gmail",
    authKind: "oauth",
    scopes: ["https://www.googleapis.com/auth/gmail.readonly"],
    capabilities: ["email.read", "email.search", "email.summarize", "email.extractTasks"],
    manualOnly: false,
    impl: GoogleIntegration,
  },
  {
    key: "gcal",
    displayName: "Google Calendar",
    authKind: "oauth",
    scopes: ["https://www.googleapis.com/auth/calendar"],
    capabilities: ["calendar.read", "calendar.write", "calendar.sync"],
    manualOnly: false,
    impl: GoogleIntegration,
  },
  {
    key: "github",
    displayName: "GitHub",
    authKind: "token",
    tokenHint: "A personal access token (classic or fine-grained). Needs no scopes for public activity.",
    scopes: ["read:user", "repo"],
    capabilities: ["repos.read", "commits.read", "prs.read", "issues.read", "contributions.read"],
    manualOnly: false,
    impl: GithubIntegration,
  },
  {
    key: "linkedin",
    displayName: "LinkedIn",
    authKind: "manual",
    scopes: [],
    capabilities: ["profile.track", "contacts.track", "content.draft"],
    manualOnly: true, // tracker only — no scraping, no unofficial API
    impl: null,
  },
];

const byKey = new Map(CATALOGUE.map((i) => [i.key, i]));
const instances = new Map();

const list = () =>
  CATALOGUE.map(({ impl, ...meta }) => meta); // never leak the class

/** Get (and memoise) the connector instance for a provider key. */
function getImpl(key) {
  const def = byKey.get(key);
  if (!def || !def.impl) return null;
  if (!instances.has(key)) instances.set(key, new def.impl(def));
  return instances.get(key);
}

const get = (key) => byKey.get(key) || null;

module.exports = { CATALOGUE, list, get, getImpl };
