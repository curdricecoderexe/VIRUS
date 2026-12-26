"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const service = require("../services/reminder.service");
const { crudController } = require("../utils/crud");

const crud = crudController(service, { key: "reminder" });

const list = asyncHandler(async (req, res) => {
  const { items, meta } = await service.list(req.user.id, req.validatedQuery);
  return ok(res, { reminders: items }, "Reminders", { meta });
});

const complete = asyncHandler(async (req, res) => {
  const r = await service.complete(req.user.id, req.params.id);
  return ok(res, { reminder: r }, "Reminder completed");
});

const snooze = asyncHandler(async (req, res) => {
  const r = await service.snooze(req.user.id, req.params.id, req.body);
  return ok(res, { reminder: r }, "Reminder snoozed");
});

const cancel = asyncHandler(async (req, res) => {
  const r = await service.cancel(req.user.id, req.params.id);
  return ok(res, { reminder: r }, "Reminder cancelled");
});

module.exports = { ...crud, list, complete, snooze, cancel };
