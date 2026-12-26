"use strict";

const service = require("../services/meeting.service");
const { crudController } = require("../utils/crud");

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");

const room = asyncHandler(async (req, res) => ok(res, { room: await service.room(req.params.slug) }, "Room"));

module.exports = { ...crudController(service, { key: "meeting" }), room };
