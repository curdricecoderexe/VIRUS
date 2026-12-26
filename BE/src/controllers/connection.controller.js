"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");
const service = require("../services/connection.service");
const { crudController } = require("../utils/crud");

const crud = crudController(service, { key: "connection" });

const create = asyncHandler(async (req, res) => {
  const doc = await service.create(req.user.id, req.body);
  return created(res, { connection: doc }, "Connection requested");
});

const respond = asyncHandler(async (req, res) => {
  const doc = await service.respond(req.user.id, req.params.id, req.body.status);
  return ok(res, { connection: doc }, "Connection updated");
});

module.exports = { ...crud, create, respond };
