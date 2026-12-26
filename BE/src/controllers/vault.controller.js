"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created, noContent } = require("../utils/ApiResponse");
const vaultService = require("../services/vault.service");

const status = asyncHandler(async (req, res) => {
  return ok(res, await vaultService.status(req.user.id), "Vault status");
});

const setup = asyncHandler(async (req, res) => {
  const data = await vaultService.setup(req.user.id, req.body);
  return created(res, data, "Vault created and unlocked");
});

const unlock = asyncHandler(async (req, res) => {
  const data = await vaultService.unlock(req.user.id, req.body);
  return ok(res, data, "Vault unlocked");
});

const lock = asyncHandler(async (req, res) => {
  return ok(res, vaultService.lock(req.user.id), "Vault locked");
});

const changePassphrase = asyncHandler(async (req, res) => {
  const data = await vaultService.changePassphrase(req.user.id, req.body);
  return ok(res, data, "Passphrase changed");
});

const list = asyncHandler(async (req, res) => {
  const { items, meta } = await vaultService.list(
    req.user.id,
    req.validatedQuery || req.query
  );
  return ok(res, { items }, "Vault items", { meta });
});

const reveal = asyncHandler(async (req, res) => {
  const data = await vaultService.reveal(req.user.id, req.params.id);
  return ok(res, data, "Decrypted item");
});

const create = asyncHandler(async (req, res) => {
  const item = await vaultService.create(req.user.id, req.body);
  return created(res, { item }, "Vault item added");
});

const update = asyncHandler(async (req, res) => {
  const item = await vaultService.update(req.user.id, req.params.id, req.body);
  return ok(res, { item }, "Vault item updated");
});

const remove = asyncHandler(async (req, res) => {
  await vaultService.remove(req.user.id, req.params.id);
  return noContent(res);
});

const generate = asyncHandler(async (req, res) => {
  return ok(res, vaultService.generate(req.body), "Generated password");
});

const strength = asyncHandler(async (req, res) => {
  return ok(res, vaultService.strength(req.body), "Password strength");
});

module.exports = {
  status,
  setup,
  unlock,
  lock,
  changePassphrase,
  list,
  reveal,
  create,
  update,
  remove,
  generate,
  strength,
};
