"use strict";

/**
 * Base class for OAuth-based external connectors (Gmail, Google Calendar,
 * GitHub). No scraping — official APIs only.
 *
 * Subclasses implement the lifecycle; tokens are always stored encrypted in the
 * Integration model (AES-256-GCM, INTEGRATION_KEY) — never in plaintext, never
 * in logs.
 */
class BaseIntegration {
  constructor(def = {}) {
    this.key = def.key; // "gmail" | "gcal" | "github" | "linkedin"
    this.displayName = def.displayName || def.key;
    this.scopes = def.scopes || [];
    this.capabilities = def.capabilities || []; // e.g. ["email.read", "tasks.extract"]
    this.manualOnly = def.manualOnly || false; // LinkedIn: tracker, no live API
  }

  /** @returns {string} provider consent URL */
  // eslint-disable-next-line no-unused-vars
  getAuthUrl(state) {
    throw new Error(`${this.key}: getAuthUrl not implemented`);
  }

  /** Exchange the callback code for tokens; return the Integration payload. */
  // eslint-disable-next-line no-unused-vars
  async handleCallback(code, ctx) {
    throw new Error(`${this.key}: handleCallback not implemented`);
  }

  // eslint-disable-next-line no-unused-vars
  async refreshTokens(integration) {
    throw new Error(`${this.key}: refreshTokens not implemented`);
  }

  /** Pull remote data into local models. Returns a summary. */
  // eslint-disable-next-line no-unused-vars
  async sync(integration, ctx) {
    throw new Error(`${this.key}: sync not implemented`);
  }

  // eslint-disable-next-line no-unused-vars
  async disconnect(integration) {
    /* best-effort remote revoke; local record removal handled by the service */
  }
}

module.exports = BaseIntegration;
