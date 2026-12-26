"use strict";

const { Router } = require("express");
const { ok } = require("../utils/ApiResponse");
const agentRegistry = require("../agents/registry");
const integrationRegistry = require("../integrations/registry");

const health = require("./health.routes");

require("../search"); // register global-search providers

const router = Router();

/**
 * API surface. Route groups are added here as each phase lands
 * (see docs/API.md and docs/ROADMAP.md). Health is live now.
 */
router.use("/health", health);

// Discoverability endpoints — safe to expose, useful for the FE shell.
router.get("/meta/agents", (req, res) =>
  ok(res, agentRegistry.list(), "Agent catalogue")
);
router.get("/meta/integrations", (req, res) =>
  ok(res, integrationRegistry.list(), "Integration catalogue")
);

router.use("/auth", require("./auth.routes")); // phase 2
router.use("/dashboard", require("./dashboard.routes")); // phase 3
router.use("/search", require("./search.routes")); // phase 4
router.use("/activity", require("./activity.routes")); // phase 5
router.use("/notifications", require("./notification.routes")); // phase 5
router.use("/categories", require("./category.routes")); // phase 5
router.use("/portfolio", require("./portfolio.routes")); // phase 6
router.use("/projects", require("./project.routes")); // phase 6, extended phase 7
router.use("/tasks", require("./task.routes")); // phase 7
router.use("/habits", require("./habit.routes")); // phase 9
router.use("/study", require("./study.routes")); // study timer, tasks, analytics
router.use("/life", require("./life.routes")); // today planner, life wheel, vision, galaxy
router.use("/notes", require("./note.routes")); // phase 10
router.use("/files", require("./file.routes")); // phase 11
router.use("/calendar", require("./calendar.routes")); // phase 12
router.use("/finance", require("./finance.routes")); // phase 13
router.use("/bookmarks", require("./bookmark.routes")); // phase 14
const contactRoutes = require("./contact.routes"); // phase 15
router.use("/contacts", contactRoutes.contacts);
router.use("/interactions", contactRoutes.interactions);
router.use("/reminders", require("./reminder.routes")); // phase 16
router.use("/prompts", require("./prompt.routes")); // phase 17
router.use("/analytics", require("./analytics.routes")); // phase 18
router.use("/integrations", require("./integration.routes")); // phase 19
router.use("/email", require("./email.routes")); // phase 19
router.use("/linkedin", require("./linkedin.routes")); // phase 19
router.use("/agents", require("./agent.routes")); // phase 20
router.use("/vault", require("./vault.routes")); // phase 21
router.use("/settings", require("./settings.routes")); // phase 21
router.use("/data", require("./data.routes")); // phase 21
router.use("/assistant", require("./assistant.routes")); // chat assistant + briefing
router.use("/library", require("./library.routes")); // books, movies, anime + community
router.use("/explore", require("./explore.routes")); // trips, food spots, places + community
router.use("/meetings", require("./meeting.routes")); // phase 24
router.use("/connections", require("./connection.routes")); // phase 24
router.use("/conversations", require("./chat.routes").conversations); // phase 24
router.use("/users", require("./user.routes")); // phase 24

module.exports = router;
