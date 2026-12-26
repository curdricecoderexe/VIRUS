"use strict";

const VaultItem = require("../models/VaultItem");
const VaultKey = require("../models/VaultKey");
const ApiError = require("../utils/ApiError");
const { paginatedList } = require("../utils/query");
const session = require("./vaultSession");
const vc = require("../utils/vaultCrypto");

const CHECK_PLAINTEXT = "personalos-vault-ok";
const META_SELECT = "-secret -notesEnc";

// ── Key lifecycle ────────────────────────────────────────

async function status(userId) {
  const [key, itemCount] = await Promise.all([
    VaultKey.findOne({ user: userId }).select("passphraseUpdatedAt").lean(),
    VaultItem.countDocuments({ user: userId }),
  ]);
  return {
    initialized: !!key,
    unlocked: session.isUnlocked(userId),
    unlockExpiresAt: session.expiresAt(userId),
    itemCount,
    passphraseUpdatedAt: key?.passphraseUpdatedAt || null,
  };
}

async function setup(userId, { passphrase }) {
  const existing = await VaultKey.findOne({ user: userId }).lean();
  if (existing) throw ApiError.conflict("Vault is already set up");
  assertPassphrase(passphrase);

  const dek = vc.generateDek();
  const wrappedDek = vc.wrapDek(dek, passphrase);
  const check = vc.encWith(dek, CHECK_PLAINTEXT);

  await VaultKey.create({ user: userId, wrappedDek, check, passphraseUpdatedAt: new Date() });
  session.unlock(userId, dek);
  return status(userId);
}

async function unlock(userId, { passphrase }) {
  const key = await VaultKey.findOne({ user: userId }).select("+wrappedDek +check");
  if (!key) throw ApiError.badRequest("Vault is not set up yet", { code: "VAULT_UNINITIALIZED" });

  let dek;
  try {
    dek = vc.unwrapDek(key.wrappedDek, passphrase);
    if (vc.decWith(dek, key.check) !== CHECK_PLAINTEXT) throw new Error("check mismatch");
  } catch {
    throw ApiError.unauthorized("Incorrect vault passphrase", { code: "VAULT_BAD_PASSPHRASE" });
  }
  session.unlock(userId, dek);
  return status(userId);
}

function lock(userId) {
  session.lock(userId);
  return { unlocked: false };
}

async function changePassphrase(userId, { currentPassphrase, newPassphrase }) {
  const key = await VaultKey.findOne({ user: userId }).select("+wrappedDek +check");
  if (!key) throw ApiError.badRequest("Vault is not set up yet");
  assertPassphrase(newPassphrase);

  let dek;
  try {
    dek = vc.unwrapDek(key.wrappedDek, currentPassphrase);
    if (vc.decWith(dek, key.check) !== CHECK_PLAINTEXT) throw new Error("bad");
  } catch {
    throw ApiError.unauthorized("Current passphrase is incorrect", { code: "VAULT_BAD_PASSPHRASE" });
  }

  key.wrappedDek = vc.wrapDek(dek, newPassphrase); // item ciphertext untouched
  key.passphraseUpdatedAt = new Date();
  await key.save();
  session.unlock(userId, dek);
  return status(userId);
}

// ── Items ────────────────────────────────────────────────

function dekOrThrow(userId) {
  const dek = session.get(userId);
  if (!dek) throw new ApiError(423, "Vault is locked — unlock it first", { code: "VAULT_LOCKED" });
  return dek;
}

async function list(userId, query = {}) {
  return paginatedList(VaultItem, {
    baseFilter: { user: userId },
    query,
    searchFields: ["name", "website", "username"],
    allowedFilters: { favorite: {}, tag: { field: "tags", array: true } },
    defaultSort: "name",
    select: META_SELECT,
  });
}

async function reveal(userId, id) {
  const dek = dekOrThrow(userId);
  const item = await VaultItem.findOne({ user: userId, _id: id }).select("+secret +notesEnc");
  if (!item) throw ApiError.notFound("VaultItem not found");
  return {
    id: String(item._id),
    password: item.secret ? safeDec(dek, item.secret) : "",
    notes: item.notesEnc ? safeDec(dek, item.notesEnc) : "",
  };
}

async function create(userId, data) {
  const dek = dekOrThrow(userId);
  const { password = "", notes = "", ...meta } = data;
  const doc = await VaultItem.create({
    ...meta,
    user: userId,
    secret: password ? vc.encWith(dek, password) : undefined,
    notesEnc: notes ? vc.encWith(dek, notes) : undefined,
    strength: vc.strengthOf(password),
    lastRotatedAt: new Date(),
  });
  return doc.toJSON();
}

async function update(userId, id, data) {
  const dek = dekOrThrow(userId);
  const item = await VaultItem.findOne({ user: userId, _id: id }).select("+secret +notesEnc");
  if (!item) throw ApiError.notFound("VaultItem not found");

  const { password, notes, ...meta } = data;
  Object.assign(item, meta);

  if (password !== undefined) {
    item.secret = password ? vc.encWith(dek, password) : undefined;
    item.strength = vc.strengthOf(password);
    item.lastRotatedAt = new Date();
  }
  if (notes !== undefined) {
    item.notesEnc = notes ? vc.encWith(dek, notes) : undefined;
  }
  await item.save();
  return item.toJSON();
}

async function remove(userId, id) {
  const res = await VaultItem.deleteOne({ user: userId, _id: id });
  if (!res.deletedCount) throw ApiError.notFound("VaultItem not found");
  return true;
}

// ── Stateless helpers (no unlock needed) ─────────────────

function generate(opts) {
  const password = vc.generatePassword(opts);
  return { password, strength: vc.strengthOf(password) };
}

function strength({ password }) {
  return { score: vc.strengthOf(password || "") };
}

// ── internals ────────────────────────────────────────────

function assertPassphrase(p) {
  if (!p || String(p).length < 8) {
    throw ApiError.badRequest("Passphrase must be at least 8 characters", {
      code: "VAULT_WEAK_PASSPHRASE",
    });
  }
}

function safeDec(dek, blob) {
  try {
    return vc.decWith(dek, blob);
  } catch {
    throw new ApiError(500, "Vault data could not be decrypted", { code: "VAULT_CORRUPT" });
  }
}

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
