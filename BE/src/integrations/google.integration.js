"use strict";

const BaseIntegration = require("./BaseIntegration");
const ApiError = require("../utils/ApiError");
const env = require("../config/env");
const logger = require("../utils/logger");

const AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const USERINFO = "https://www.googleapis.com/oauth2/v3/userinfo";

const SCOPES = {
  gmail: ["https://www.googleapis.com/auth/gmail.readonly", "openid", "email", "profile"],
  gcal: ["https://www.googleapis.com/auth/calendar", "openid", "email", "profile"],
};

/**
 * Google OAuth connector for Gmail (read) and Google Calendar (sync). Uses the
 * bare OAuth2 + REST endpoints — no `googleapis` dependency.
 *
 * Requires `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI`
 * in BE/.env; `connect` still returns the consent URL without them so the flow
 * is discoverable, but the callback exchange will fail with a clear message.
 */
class GoogleIntegration extends BaseIntegration {
  constructor(def) {
    super(def);
    this.provider = def.key; // "gmail" | "gcal"
  }

  get configured() {
    return !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REDIRECT_URI);
  }

  getAuthUrl(state) {
    const params = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID || "MISSING_GOOGLE_CLIENT_ID",
      redirect_uri: env.GOOGLE_REDIRECT_URI || "http://localhost:4000/api/integrations/callback",
      response_type: "code",
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      scope: SCOPES[this.provider].join(" "),
      state,
    });
    return `${AUTH}?${params}`;
  }

  async handleCallback(code) {
    if (!this.configured) {
      throw ApiError.badRequest(
        "Google credentials are not set — add GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REDIRECT_URI to BE/.env"
      );
    }
    const body = new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: env.GOOGLE_REDIRECT_URI,
      grant_type: "authorization_code",
    });
    const res = await fetch(TOKEN, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) {
      const err = await res.text();
      logger.warn({ err }, "google token exchange failed");
      throw new ApiError(502, "Google rejected the authorization code");
    }
    const tok = await res.json();
    const who = await fetch(USERINFO, {
      headers: { Authorization: `Bearer ${tok.access_token}` },
    }).then((r) => (r.ok ? r.json() : {}));

    return {
      account: { email: who.email || "", name: who.name || "" },
      scopes: SCOPES[this.provider],
      token: {
        access_token: tok.access_token,
        refresh_token: tok.refresh_token || "",
        expires_at: Date.now() + (tok.expires_in || 3600) * 1000,
      },
    };
  }

  async refreshTokens(ctx, integration) {
    const secret = ctx.readSecret(integration);
    if (!secret?.refresh_token) throw ApiError.badRequest("No refresh token — reconnect Google");
    const res = await fetch(TOKEN, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        refresh_token: secret.refresh_token,
        grant_type: "refresh_token",
      }),
    });
    if (!res.ok) throw new ApiError(502, "Google token refresh failed");
    const tok = await res.json();
    return {
      ...secret,
      access_token: tok.access_token,
      expires_at: Date.now() + (tok.expires_in || 3600) * 1000,
    };
  }

  async accessToken(ctx, integration) {
    let secret = ctx.readSecret(integration);
    if (!secret) throw ApiError.badRequest("Google connection has no token");
    if (secret.expires_at && secret.expires_at < Date.now() + 60000) {
      secret = await this.refreshTokens(ctx, integration);
      await ctx.storeSecret(integration, secret);
    }
    return secret.access_token;
  }

  async sync(integration, ctx) {
    const token = await this.accessToken(ctx, integration);
    if (this.provider === "gcal") return this._syncCalendar(token, ctx);
    return this._syncGmail(token, ctx);
  }

  async _syncCalendar(token, ctx) {
    const CalendarEvent = require("../models/CalendarEvent");
    const now = new Date();
    const timeMax = new Date(now.getTime() + 60 * 86400000);
    const url = new URL("https://www.googleapis.com/calendar/v3/calendars/primary/events");
    url.searchParams.set("timeMin", now.toISOString());
    url.searchParams.set("timeMax", timeMax.toISOString());
    url.searchParams.set("singleEvents", "true");
    url.searchParams.set("maxResults", "250");

    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new ApiError(502, `Google Calendar sync failed (${res.status})`);
    const data = await res.json();

    let imported = 0;
    for (const ev of data.items || []) {
      if (ev.status === "cancelled") continue;
      const start = ev.start?.dateTime || ev.start?.date;
      const end = ev.end?.dateTime || ev.end?.date || start;
      if (!start) continue;
      await CalendarEvent.updateOne(
        { user: ctx.userId, source: "google", externalId: ev.id },
        {
          $set: {
            user: ctx.userId,
            title: ev.summary || "(no title)",
            description: ev.description || "",
            location: ev.location || "",
            start: new Date(start),
            end: new Date(end),
            allDay: !ev.start?.dateTime,
            source: "google",
            externalId: ev.id,
          },
        },
        { upsert: true }
      );
      imported += 1;
    }
    return { summary: { imported, scanned: (data.items || []).length } };
  }

  async _syncGmail(token, ctx) {
    const EmailThread = require("../models/EmailThread");
    const listRes = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/threads?maxResults=25&q=in:inbox",
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!listRes.ok) throw new ApiError(502, `Gmail sync failed (${listRes.status})`);
    const { threads = [] } = await listRes.json();

    let imported = 0;
    for (const t of threads) {
      const tRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/threads/${t.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!tRes.ok) continue;
      const full = await tRes.json();
      const last = full.messages?.[full.messages.length - 1];
      const h = (name) =>
        last?.payload?.headers?.find((x) => x.name.toLowerCase() === name.toLowerCase())?.value || "";
      await EmailThread.updateOne(
        { user: ctx.userId, externalId: t.id },
        {
          $set: {
            user: ctx.userId,
            provider: "gmail",
            externalId: t.id,
            subject: h("Subject") || "(no subject)",
            from: h("From"),
            snippet: full.messages?.[0]?.snippet || "",
            date: h("Date") ? new Date(h("Date")) : new Date(),
            unread: (last?.labelIds || []).includes("UNREAD"),
            messageCount: full.messages?.length || 1,
          },
        },
        { upsert: true }
      );
      imported += 1;
    }
    return { summary: { imported, scanned: threads.length } };
  }
}

module.exports = GoogleIntegration;
