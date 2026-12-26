"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const dataService = require("../services/data.service");

const exportArchive = asyncHandler(async (req, res) => {
  const includeVault = req.validatedQuery?.includeVault || req.query.includeVault;
  const archive = await dataService.exportArchive(req.user.id, { includeVault });

  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="personalos-export-${stamp}.json"`
  );
  return res.status(200).send(JSON.stringify(archive, null, 2));
});

const importArchive = asyncHandler(async (req, res) => {
  const result = await dataService.importArchive(req.user.id, req.body?.archive || req.body);
  return ok(res, result, "Import complete");
});

module.exports = { exportArchive, importArchive };
