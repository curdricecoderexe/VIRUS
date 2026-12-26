"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created, noContent } = require("../utils/ApiResponse");
const finance = require("../services/finance.service");
const categoryService = require("../services/category.service");

// ── Transactions (kind fixed by the route) ───────────────
const listTx = (kind) =>
  asyncHandler(async (req, res) => {
    const { items, meta } = await finance.listTransactions(req.user.id, kind, req.validatedQuery);
    return ok(res, { transactions: items }, `${kind} list`, { meta });
  });

const createTx = (kind) =>
  asyncHandler(async (req, res) => {
    const tx = await finance.createTransaction(req.user.id, kind, req.body);
    return created(res, { transaction: tx }, `${kind} added`);
  });

const updateTx = asyncHandler(async (req, res) => {
  const tx = await finance.updateTransaction(req.user.id, req.params.id, req.body);
  return ok(res, { transaction: tx }, "Transaction updated");
});

const removeTx = asyncHandler(async (req, res) => {
  await finance.removeTransaction(req.user.id, req.params.id);
  return noContent(res);
});

// ── Budgets ──────────────────────────────────────────────
const listBudgets = asyncHandler(async (req, res) => {
  const items = await finance.listBudgets(req.user.id);
  return ok(res, { budgets: items }, "Budgets");
});
const createBudget = asyncHandler(async (req, res) => {
  const b = await finance.upsertBudget(req.user.id, req.body);
  return created(res, { budget: b }, "Budget saved");
});
const updateBudget = asyncHandler(async (req, res) => {
  const b = await finance.updateBudget(req.user.id, req.params.id, req.body);
  return ok(res, { budget: b }, "Budget updated");
});
const removeBudget = asyncHandler(async (req, res) => {
  await finance.removeBudget(req.user.id, req.params.id);
  return noContent(res);
});

// ── Recurring ────────────────────────────────────────────
const listRecurring = asyncHandler(async (req, res) => {
  const items = await finance.listRecurring(req.user.id);
  return ok(res, { recurring: items }, "Recurring transactions");
});
const createRecurring = asyncHandler(async (req, res) => {
  const r = await finance.createRecurring(req.user.id, req.body);
  return created(res, { recurring: r }, "Recurring transaction created");
});
const updateRecurring = asyncHandler(async (req, res) => {
  const r = await finance.updateRecurring(req.user.id, req.params.id, req.body);
  return ok(res, { recurring: r }, "Recurring transaction updated");
});
const removeRecurring = asyncHandler(async (req, res) => {
  await finance.removeRecurring(req.user.id, req.params.id);
  return noContent(res);
});
const runRecurring = asyncHandler(async (req, res) => {
  const result = await finance.runRecurring(req.user.id, req.params.id);
  return created(res, result, "Recurring transaction run");
});

// ── Analytics + categories ───────────────────────────────
const summary = asyncHandler(async (req, res) => {
  const data = await finance.summary(req.user.id, req.validatedQuery || {});
  return ok(res, data, "Finance summary");
});
const trends = asyncHandler(async (req, res) => {
  const data = await finance.trends(req.user.id, req.validatedQuery || {});
  return ok(res, { trends: data }, "Finance trends");
});
const listCategories = asyncHandler(async (req, res) => {
  const items = await categoryService.list(req.user.id, { kind: "finance" });
  return ok(res, { categories: items }, "Finance categories");
});
const createCategory = asyncHandler(async (req, res) => {
  const cat = await categoryService.create(req.user.id, { ...req.body, kind: "finance" });
  return created(res, { category: cat }, "Category created");
});

module.exports = {
  listIncome: listTx("income"),
  createIncome: createTx("income"),
  listExpense: listTx("expense"),
  createExpense: createTx("expense"),
  updateTx,
  removeTx,
  listBudgets,
  createBudget,
  updateBudget,
  removeBudget,
  listRecurring,
  createRecurring,
  updateRecurring,
  removeRecurring,
  runRecurring,
  summary,
  trends,
  listCategories,
  createCategory,
};
