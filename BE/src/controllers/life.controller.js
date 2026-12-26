"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");
const life = require("../services/life.service");
const { brain: buildBrain, analytics: brainAnalytics } = require("../services/brain.service");
const recapService = require("../services/recap.service");

const tzOf = (req) => req.validatedQuery?.tz || (typeof req.query?.tz === "string" ? req.query.tz : "UTC");
function safeTz(tz) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

const today = asyncHandler(async (req, res) => {
  const data = await life.today(req.user.id, { ...(req.validatedQuery || {}), tz: safeTz(tzOf(req)) });
  return ok(res, data, "Today");
});

const updateDay = asyncHandler(async (req, res) => {
  const data = await life.updateDay(req.user.id, req.params.date, req.body, safeTz(tzOf(req)));
  return ok(res, data, "Day saved");
});

const days = asyncHandler(async (req, res) => {
  const items = await life.days(req.user.id, req.validatedQuery, safeTz(tzOf(req)));
  return ok(res, { days: items }, "Days");
});

const overview = asyncHandler(async (req, res) => {
  const data = await life.overview(req.user.id, { ...(req.validatedQuery || {}), tz: safeTz(tzOf(req)) });
  return ok(res, data, "Year overview");
});

const profile = asyncHandler(async (req, res) => {
  const p = await life.getProfile(req.user.id);
  return ok(res, { profile: p, areas: life.LIFE_AREAS }, "Life profile");
});

const updateProfile = asyncHandler(async (req, res) => {
  const p = await life.updateProfile(req.user.id, req.body);
  return ok(res, { profile: p }, "Life profile saved");
});

const addWheel = asyncHandler(async (req, res) => {
  const p = await life.addWheel(req.user.id, req.body, safeTz(tzOf(req)));
  return created(res, { profile: p }, "Life wheel saved");
});

const galaxy = asyncHandler(async (req, res) => {
  const data = await life.galaxy(req.user.id);
  return ok(res, data, "Galaxy");
});

const brain = asyncHandler(async (req, res) => {
  const data = await buildBrain(req.user.id, { tz: safeTz(tzOf(req)) });
  return ok(res, data, "Brain");
});

const analytics = asyncHandler(async (req, res) => {
  const days = Number(req.query?.days) || 90;
  const data = await brainAnalytics(req.user.id, { tz: safeTz(tzOf(req)), days });
  return ok(res, data, "Brain analytics");
});

const recap = asyncHandler(async (req, res) => {
  const data = await recapService.recap(req.user.id, { tz: safeTz(tzOf(req)) });
  return ok(res, data, "Recap");
});

module.exports = { brain, analytics, recap, today, updateDay, days, overview, profile, updateProfile, addWheel, galaxy };
