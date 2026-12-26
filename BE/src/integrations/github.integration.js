"use strict";

const BaseIntegration = require("./BaseIntegration");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

const GH = "https://api.github.com";
const headers = (token) => ({
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github+json",
  "User-Agent": "PersonalOS-Integration/1.0",
  "X-GitHub-Api-Version": "2022-11-28",
});

/**
 * GitHub connector. Uses a Personal Access Token (classic or fine-grained) —
 * no OAuth app required. `sync` aggregates the authenticated user's recent
 * events into a daily contribution count.
 */
class GithubIntegration extends BaseIntegration {
  /** Validate a PAT and return the account payload + the token to store. */
  async connectWithToken(token) {
    const res = await fetch(`${GH}/user`, { headers: headers(token) });
    if (res.status === 401) throw ApiError.badRequest("GitHub rejected that token");
    if (!res.ok) throw new ApiError(502, `GitHub error ${res.status}`);
    const u = await res.json();
    return {
      account: { username: u.login, name: u.name || u.login, email: u.email || "" },
      scopes: (res.headers.get("x-oauth-scopes") || "").split(",").map((s) => s.trim()).filter(Boolean),
      token,
    };
  }

  async sync(integration, ctx) {
    const token = ctx.readSecret(integration);
    if (!token) throw ApiError.badRequest("GitHub connection has no token");
    const login = integration.account.username;

    const [userRes, eventsRes] = await Promise.all([
      fetch(`${GH}/user`, { headers: headers(token) }),
      fetch(`${GH}/users/${login}/events?per_page=100`, { headers: headers(token) }),
    ]);
    if (!eventsRes.ok) {
      throw new ApiError(502, `GitHub events fetch failed (${eventsRes.status})`);
    }
    const user = userRes.ok ? await userRes.json() : {};
    const events = await eventsRes.json();

    const byDay = {};
    let commits = 0;
    let prs = 0;
    let issues = 0;
    for (const e of events) {
      const day = String(e.created_at).slice(0, 10);
      let n = 1;
      if (e.type === "PushEvent") {
        n = e.payload?.commits?.length || 1;
        commits += n;
      } else if (e.type === "PullRequestEvent") prs += 1;
      else if (e.type === "IssuesEvent") issues += 1;
      byDay[day] = (byDay[day] || 0) + n;
    }

    // Persist a daily rollup so the analytics module can serve it.
    const AnalyticsRollup = require("../models/AnalyticsRollup");
    const mongoose = require("mongoose");
    const ops = Object.entries(byDay).map(([day, value]) => ({
      updateOne: {
        filter: {
          user: new mongoose.Types.ObjectId(String(ctx.userId)),
          metric: "github.contributions",
          grain: "day",
          bucket: new Date(`${day}T00:00:00.000Z`),
        },
        update: { $set: { value, computedAt: new Date() } },
        upsert: true,
      },
    }));
    if (ops.length) await AnalyticsRollup.bulkWrite(ops, { ordered: false }).catch((err) => {
      logger.warn({ err }, "github rollup write failed");
    });

    return {
      summary: {
        eventsScanned: events.length,
        commits,
        prs,
        issues,
        activeDays: Object.keys(byDay).length,
        publicRepos: user.public_repos,
        followers: user.followers,
        byDay,
      },
      cursor: events[0]?.id ? String(events[0].id) : "",
    };
  }
}

module.exports = GithubIntegration;
