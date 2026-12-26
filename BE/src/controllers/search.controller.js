"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const searchService = require("../services/search.service");

const search = asyncHandler(async (req, res) => {
  const { q, types, limit } = req.validatedQuery;
  const data = await searchService.search(req.user, { q, types, limit });
  return ok(res, data, "Search results");
});

module.exports = { search };
