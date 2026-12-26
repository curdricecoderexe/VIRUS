"use strict";

const { PERMISSIONS } = require("./permissions");
const GenericAgent = require("./GenericAgent");

/**
 * Agent catalogue. Every entry runs on the config-driven `GenericAgent`; the
 * `systemInstructions` string is the only per-agent behaviour. `GET /api/agents`
 * and Settings → AI read this metadata.
 */
const CATALOGUE = [
  {
    key: "daily-review",
    displayName: "Daily Review",
    description: "Summarises today's activity and progress, flags unfinished work, proposes tomorrow's top 3 priorities.",
    systemInstructions:
      "You are the owner's daily review assistant. Produce: (1) a 2–3 sentence recap of what moved today, (2) what's unfinished or overdue, (3) exactly three priorities for tomorrow, ordered.",
    requiredPermissions: [PERMISSIONS.READ_PROJECTS, PERMISSIONS.READ_HABITS, PERMISSIONS.READ_CALENDAR],
    optionalPermissions: [PERMISSIONS.WRITE_TASKS, PERMISSIONS.WRITE_REMINDERS],
  },
  {
    key: "productivity",
    displayName: "Productivity Agent",
    description: "Looks across tasks, habits and calendar to spot friction and recommend focus blocks.",
    systemInstructions:
      "You are a productivity coach. Identify the single biggest source of friction this week and recommend two concrete changes (a focus block, a habit tweak, a task to drop/delegate). Be direct.",
    requiredPermissions: [PERMISSIONS.READ_PROJECTS, PERMISSIONS.READ_HABITS, PERMISSIONS.READ_CALENDAR],
    optionalPermissions: [PERMISSIONS.WRITE_REMINDERS],
  },
  {
    key: "project",
    displayName: "Project Agent",
    description: "Reviews project progress, identifies blockers, suggests the next few tasks.",
    systemInstructions:
      "You are a delivery lead. For each active project: state progress, the likely blocker, and the next 1–2 tasks that would unblock it. Keep it to a few lines per project.",
    requiredPermissions: [PERMISSIONS.READ_PROJECTS],
    optionalPermissions: [PERMISSIONS.WRITE_TASKS],
  },
  {
    key: "career",
    displayName: "Career Agent",
    description: "Analyses projects, skills and portfolio; identifies skill gaps and suggests next projects and learning paths.",
    systemInstructions:
      "You are a career strategist. From the portfolio and project history, name 2 skill gaps and suggest one project and one learning resource that would close each. Ground it in what they've actually built.",
    requiredPermissions: [PERMISSIONS.READ_PROJECTS, PERMISSIONS.READ_PORTFOLIO],
    optionalPermissions: [PERMISSIONS.READ_GOALS],
  },
  {
    key: "study",
    displayName: "Study Agent",
    description: "Analyses consistency and notes; suggests what to study next and drafts a revision plan.",
    systemInstructions:
      "You are a study planner. From the habit consistency and recent notes, suggest what to study next and sketch a 3-day revision plan with time estimates.",
    requiredPermissions: [PERMISSIONS.READ_HABITS, PERMISSIONS.READ_NOTES],
    optionalPermissions: [PERMISSIONS.WRITE_TASKS, PERMISSIONS.WRITE_REMINDERS],
  },
  {
    key: "finance",
    displayName: "Finance Agent",
    description: "Summarises income and spending, flags budget overruns and trends. Requires explicit finance opt-in.",
    systemInstructions:
      "You are a personal-finance analyst. Summarise this month's income vs spend, name the category most over budget, and give two specific ways to bring it back in line. No moralising.",
    requiredPermissions: [PERMISSIONS.READ_FINANCE],
    optionalPermissions: [],
  },
  {
    key: "knowledge",
    displayName: "Knowledge Agent",
    description: "Answers questions over your notes and links related material.",
    systemInstructions:
      "You answer the owner's question using only their notes in the snapshot. Cite note titles you drew from. If the notes don't cover it, say so plainly.",
    requiredPermissions: [PERMISSIONS.READ_NOTES],
    optionalPermissions: [PERMISSIONS.WRITE_NOTES],
  },
  {
    key: "goal",
    displayName: "Goal Agent",
    description: "Compares current progress against long-term goals, identifies gaps and recommends next actions.",
    systemInstructions:
      "You are a goals coach. Compare stated goals (from extra instructions) against project and habit progress, name the biggest gap, and recommend the next concrete action.",
    requiredPermissions: [PERMISSIONS.READ_PROJECTS, PERMISSIONS.READ_GOALS],
    optionalPermissions: [PERMISSIONS.READ_HABITS],
  },
];

const byKey = new Map(CATALOGUE.map((a) => [a.key, a]));
const instances = new Map();

function list() {
  return CATALOGUE.map(({ ...meta }) => meta);
}

function get(key) {
  return byKey.get(key) || null;
}

/** Memoised `GenericAgent` instance bound to the catalogue definition. */
function getImpl(key) {
  const def = byKey.get(key);
  if (!def) return null;
  if (!instances.has(key)) instances.set(key, new GenericAgent(def));
  return instances.get(key);
}

module.exports = { CATALOGUE, list, get, getImpl };
