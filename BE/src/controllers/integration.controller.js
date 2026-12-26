"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const service = require("../services/integration.service");
const env = require("../config/env");

const list = asyncHandler(async (req, res) => {
  const items = await service.list(req.user.id);
  return ok(res, { integrations: items }, "Integrations");
});

const connect = asyncHandler(async (req, res) => {
  const data = await service.connect(req.user.id, req.params.provider, req.body || {});
  return ok(res, data, "Connect");
});

/** OAuth redirect target — no session auth (identity is in the signed `state`). */
const callback = asyncHandler(async (req, res) => {
  const { state, code, error } = req.query;
  const redirect = (qs) => res.redirect(`${env.CLIENT_ORIGIN.split(",")[0]}/settings?${qs}`);
  if (error) return redirect(`integration=error&message=${encodeURIComponent(error)}`);
  try {
    const { provider } = await service.handleCallback(state, code);
    return redirect(`integration=connected&provider=${provider}`);
  } catch (err) {
    return redirect(`integration=error&message=${encodeURIComponent(err.message)}`);
  }
});

const sync = asyncHandler(async (req, res) => {
  const summary = await service.sync(req.user.id, req.params.provider);
  return ok(res, { summary }, "Synced");
});

const disconnect = asyncHandler(async (req, res) => {
  await service.disconnect(req.user.id, req.params.provider);
  return ok(res, {}, "Disconnected");
});

module.exports = { list, connect, callback, sync, disconnect };
