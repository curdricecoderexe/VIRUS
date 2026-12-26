"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");
const service = require("../services/agent.service");

const list = asyncHandler(async (req, res) => {
  const items = await service.list(req.user.id);
  return ok(res, { agents: items }, "Agents");
});

const getOne = asyncHandler(async (req, res) => {
  const agent = await service.getOne(req.user.id, req.params.key);
  return ok(res, { agent }, "Agent");
});

const patch = asyncHandler(async (req, res) => {
  const agent = await service.configure(req.user.id, req.params.key, req.body);
  return ok(res, { agent }, "Agent updated");
});

const run = asyncHandler(async (req, res) => {
  const result = await service.run(req.user.id, req.params.key, req.body.input, req.user);
  return created(res, result, "Agent run");
});

const executions = asyncHandler(async (req, res) => {
  const items = await service.listExecutions(req.user.id, req.params.key);
  return ok(res, { executions: items }, "Executions");
});

const execution = asyncHandler(async (req, res) => {
  const item = await service.getExecution(req.user.id, req.params.id);
  return ok(res, { execution: item }, "Execution");
});

module.exports = { list, getOne, patch, run, executions, execution };
