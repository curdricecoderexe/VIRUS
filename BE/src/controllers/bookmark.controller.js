"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");
const bookmarkService = require("../services/bookmark.service");
const { crudController } = require("../utils/crud");

const crud = crudController(bookmarkService, { key: "bookmark" });

const create = asyncHandler(async (req, res) => {
  const bm = await bookmarkService.create(req.user.id, req.body);
  return created(res, { bookmark: bm }, "Bookmark added");
});

const update = asyncHandler(async (req, res) => {
  const bm = await bookmarkService.update(req.user.id, req.params.id, req.body);
  return ok(res, { bookmark: bm }, "Bookmark updated");
});

const summarize = asyncHandler(async (req, res) => {
  const bm = await bookmarkService.summarize(req.user.id, req.params.id);
  return ok(res, { bookmark: bm }, "Summary generated");
});

const folders = asyncHandler(async (req, res) => {
  const items = await bookmarkService.folders(req.user.id);
  return ok(res, { folders: items }, "Folders");
});

module.exports = { ...crud, create, update, summarize, folders };
