"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const portfolioService = require("../services/portfolio.service");
const { crudController } = require("../utils/crud");

// ── Profile ──────────────────────────────────────────────
const getProfile = asyncHandler(async (req, res) => {
  const data = await portfolioService.getProfile(req.user.id);
  return ok(res, data, "Profile");
});

const updateProfile = asyncHandler(async (req, res) => {
  const data = await portfolioService.updateProfile(req.user.id, req.body);
  return ok(res, data, "Profile updated");
});

// ── Public portfolio (no auth) ───────────────────────────
const publicPortfolio = asyncHandler(async (req, res) => {
  const data = await portfolioService.publicPortfolio(req.params.handle);
  return ok(res, data, "Public portfolio");
});

// ── Item sub-resources ───────────────────────────────────
const skills = crudController(portfolioService.skills, { key: "skill" });
const experience = crudController(portfolioService.experience, { key: "experience" });
const education = crudController(portfolioService.education, { key: "education" });
const achievements = crudController(portfolioService.achievements, {
  key: "achievement",
});

module.exports = {
  getProfile,
  updateProfile,
  publicPortfolio,
  skills,
  experience,
  education,
  achievements,
};
