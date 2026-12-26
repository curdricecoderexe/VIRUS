"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created, noContent } = require("../utils/ApiResponse");
const categoryService = require("../services/category.service");

const list = asyncHandler(async (req, res) => {
  const items = await categoryService.list(req.user.id, req.validatedQuery);
  return ok(res, { categories: items }, "Categories");
});

const create = asyncHandler(async (req, res) => {
  const cat = await categoryService.create(req.user.id, req.body);
  return created(res, { category: cat }, "Category created");
});

const update = asyncHandler(async (req, res) => {
  const cat = await categoryService.update(req.user.id, req.params.id, req.body);
  return ok(res, { category: cat }, "Category updated");
});

const remove = asyncHandler(async (req, res) => {
  await categoryService.remove(req.user.id, req.params.id);
  return noContent(res);
});

module.exports = { list, create, update, remove };
