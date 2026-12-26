"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");
const service = require("../services/library.service");
const { crudController } = require("../utils/crud");

const crud = crudController(service, { key: "item" });

const create = asyncHandler(async (req, res) => created(res, { item: await service.create(req.user.id, req.body) }, "Saved"));
const update = asyncHandler(async (req, res) => ok(res, { item: await service.update(req.user.id, req.params.id, req.body) }, "Updated"));
const stats = asyncHandler(async (req, res) => ok(res, await service.stats(req.user.id), "Stats"));
const feed = asyncHandler(async (req, res) => ok(res, { items: await service.feed(req.user.id, req.query) }, "Community"));
const like = asyncHandler(async (req, res) => ok(res, await service.toggleLike(req.user.id, req.params.id), "Liked"));
const save = asyncHandler(async (req, res) => created(res, { item: await service.saveCopy(req.user.id, req.params.id) }, "Saved to your list"));

module.exports = { ...crud, create, update, stats, feed, like, save };
