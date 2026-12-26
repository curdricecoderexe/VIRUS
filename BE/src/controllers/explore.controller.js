"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");
const service = require("../services/explore.service");
const { crudController } = require("../utils/crud");

const crud = crudController(service, { key: "place" });

const create = asyncHandler(async (req, res) => created(res, { place: await service.create(req.user.id, req.body) }, "Saved"));
const update = asyncHandler(async (req, res) => ok(res, { place: await service.update(req.user.id, req.params.id, req.body) }, "Updated"));
const stats = asyncHandler(async (req, res) => ok(res, await service.stats(req.user.id), "Stats"));
const feed = asyncHandler(async (req, res) => ok(res, { items: await service.feed(req.user.id, req.query) }, "Community"));
const like = asyncHandler(async (req, res) => ok(res, await service.toggleLike(req.user.id, req.params.id), "Liked"));
const save = asyncHandler(async (req, res) => created(res, { place: await service.saveCopy(req.user.id, req.params.id) }, "Saved to your list"));
const check = asyncHandler(async (req, res) => ok(res, { place: await service.toggleCheck(req.user.id, req.params.id, req.params.itemId) }, "Updated"));

module.exports = { ...crud, create, update, stats, feed, like, save, check };
