"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const noteService = require("../services/note.service");
const { crudController } = require("../utils/crud");

const crud = crudController(noteService, { key: "note" });

const backlinks = asyncHandler(async (req, res) => {
  const items = await noteService.backlinks(req.user.id, req.params.id);
  return ok(res, { backlinks: items }, "Backlinks");
});

const graph = asyncHandler(async (req, res) => {
  const data = await noteService.graph(req.user.id);
  return ok(res, data, "Note graph");
});

const folders = asyncHandler(async (req, res) => {
  const items = await noteService.folders(req.user.id);
  return ok(res, { folders: items }, "Folders");
});

const ask = asyncHandler(async (req, res) => {
  const data = await noteService.ask(req.user.id, req.body.q);
  return ok(res, data, "Knowledge answer");
});

module.exports = { ...crud, backlinks, graph, folders, ask };
