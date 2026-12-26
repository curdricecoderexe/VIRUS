"use strict";

const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const Recurring = require("../models/RecurringTransaction");
const Category = require("../models/Category");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const { crudService } = require("../utils/crud");
const { paginatedList } = require("../utils/query");

const oid = (id) => new mongoose.Types.ObjectId(String(id));

// ── Transactions ─────────────────────────────────────────
const txBase = crudService(Transaction, {
  searchFields: ["merchant", "source", "notes"],
  allowedFilters: { kind: {}, category: {}, tag: { field: "tags", array: true } },
  defaultSort: "-date",
  populate: { path: "category", select: "name color" },
  titleField: "merchant",
});

async function listTransactions(userId, kind, query = {}) {
  const extra = { ...(kind ? { kind } : {}) };
  if (query.from || query.to) {
    extra.date = {};
    if (query.from) extra.date.$gte = new Date(query.from);
    if (query.to) extra.date.$lte = new Date(query.to);
  }
  return paginatedList(Transaction, {
    baseFilter: { user: userId, ...extra },
    query,
    searchFields: ["merchant", "source", "notes"],
    allowedFilters: { category: {}, tag: { field: "tags", array: true } },
    defaultSort: "-date",
    populate: { path: "category", select: "name color" },
  });
}

async function createTransaction(userId, kind, data) {
  const tx = await Transaction.create({ ...data, kind, user: userId });
  await activity.record({
    user: userId,
    type: kind === "income" ? "income.added" : "expense.added",
    entityType: "Transaction",
    entityId: tx._id,
    title: (kind === "income" ? tx.source : tx.merchant) || tx.notes || `${kind} ${tx.amount}`,
    meta: { amount: tx.amount, currency: tx.currency },
  });
  return tx.populate({ path: "category", select: "name color" });
}

async function updateTransaction(userId, id, data) {
  const tx = await txBase.getById(userId, id);
  Object.assign(tx, data);
  await tx.save();
  return tx.populate({ path: "category", select: "name color" });
}

const removeTransaction = txBase.remove;

// ── Budgets ──────────────────────────────────────────────
async function listBudgets(userId) {
  return Budget.find({ user: userId }).populate({ path: "category", select: "name color" }).sort({ createdAt: 1 });
}

async function upsertBudget(userId, data) {
  const existing = await Budget.findOne({ user: userId, category: data.category, period: data.period || "monthly" });
  let budget;
  if (existing) {
    Object.assign(existing, data);
    budget = await existing.save();
  } else {
    budget = await Budget.create({ ...data, user: userId });
    await activity.record({
      user: userId,
      type: "budget.set",
      entityType: "Budget",
      entityId: budget._id,
      title: `Budget ${budget.amount}`,
    });
  }
  return budget.populate({ path: "category", select: "name color" });
}

async function updateBudget(userId, id, data) {
  const b = await Budget.findOne({ _id: id, user: userId });
  if (!b) throw ApiError.notFound("Budget not found");
  Object.assign(b, data);
  await b.save();
  return b.populate({ path: "category", select: "name color" });
}

async function removeBudget(userId, id) {
  const res = await Budget.deleteOne({ _id: id, user: userId });
  if (!res.deletedCount) throw ApiError.notFound("Budget not found");
  return true;
}

// ── Recurring ────────────────────────────────────────────
function advance(date, freq, interval) {
  const d = new Date(date);
  if (freq === "daily") d.setDate(d.getDate() + interval);
  else if (freq === "weekly") d.setDate(d.getDate() + interval * 7);
  else if (freq === "monthly") d.setMonth(d.getMonth() + interval);
  else if (freq === "yearly") d.setFullYear(d.getFullYear() + interval);
  return d;
}

async function listRecurring(userId) {
  return Recurring.find({ user: userId }).populate({ path: "category", select: "name color" }).sort({ nextRunOn: 1 });
}

async function createRecurring(userId, data) {
  const r = await Recurring.create({
    ...data,
    user: userId,
    nextRunOn: data.nextRunOn ? new Date(data.nextRunOn) : new Date(),
  });
  return r.populate({ path: "category", select: "name color" });
}

async function updateRecurring(userId, id, data) {
  const r = await Recurring.findOne({ _id: id, user: userId });
  if (!r) throw ApiError.notFound("Recurring transaction not found");
  Object.assign(r, data);
  await r.save();
  return r.populate({ path: "category", select: "name color" });
}

async function removeRecurring(userId, id) {
  const res = await Recurring.deleteOne({ _id: id, user: userId });
  if (!res.deletedCount) throw ApiError.notFound("Recurring transaction not found");
  return true;
}

/** Materialise one occurrence of a recurring template into a real Transaction. */
async function runRecurring(userId, id) {
  const r = await Recurring.findOne({ _id: id, user: userId });
  if (!r) throw ApiError.notFound("Recurring transaction not found");
  const tx = await createTransaction(userId, r.kind, {
    amount: r.amount,
    currency: r.currency,
    date: r.nextRunOn,
    category: r.category,
    notes: r.notes,
    merchant: r.merchant,
    source: r.source || r.label,
    paymentMethod: r.paymentMethod,
    recurringId: r._id,
  });
  r.lastRunOn = r.nextRunOn;
  r.nextRunOn = advance(r.nextRunOn, r.frequency, r.interval || 1);
  await r.save();
  return { transaction: tx, recurring: await r.populate({ path: "category", select: "name color" }) };
}

// ── Analytics ────────────────────────────────────────────
function monthRange(ref = new Date()) {
  const from = new Date(ref.getFullYear(), ref.getMonth(), 1);
  const to = new Date(ref.getFullYear(), ref.getMonth() + 1, 0, 23, 59, 59, 999);
  return { from, to };
}

async function summary(userId, { from, to } = {}) {
  const range = from || to ? { from: new Date(from), to: new Date(to) } : monthRange();
  const match = { user: oid(userId), date: { $gte: range.from, $lte: range.to } };

  const [totals, byCat, budgets] = await Promise.all([
    Transaction.aggregate([
      { $match: match },
      { $group: { _id: "$kind", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      { $match: match },
      { $group: { _id: { category: "$category", kind: "$kind" }, total: { $sum: "$amount" } } },
    ]),
    listBudgets(userId),
  ]);

  const income = totals.find((t) => t._id === "income")?.total || 0;
  const expense = totals.find((t) => t._id === "expense")?.total || 0;

  const catIds = [...new Set(byCat.map((c) => c._id.category).filter(Boolean).map(String))];
  const cats = await Category.find({ _id: { $in: catIds } }).select("name color").lean();
  const catMap = new Map(cats.map((c) => [String(c._id), c]));

  const categorySpend = {};
  for (const row of byCat) {
    const key = row._id.category ? String(row._id.category) : "uncategorised";
    categorySpend[key] = categorySpend[key] || {
      id: row._id.category ? key : null,
      name: catMap.get(key)?.name || "Uncategorised",
      color: catMap.get(key)?.color || "#8b909a",
      income: 0,
      expense: 0,
    };
    categorySpend[key][row._id.kind] += row.total;
  }

  const budgetRows = budgets.map((b) => {
    const spent = categorySpend[String(b.category?._id)]?.expense || 0;
    return {
      id: b.id,
      category: b.category ? { id: String(b.category._id), name: b.category.name, color: b.category.color } : null,
      period: b.period,
      amount: b.amount,
      spent,
      remaining: b.amount - spent,
      pct: b.amount ? Math.round((spent / b.amount) * 100) : 0,
    };
  });

  return {
    range: { from: range.from, to: range.to },
    income,
    expense,
    net: income - expense,
    currency: "INR",
    byCategory: Object.values(categorySpend).sort((a, b) => b.expense - a.expense),
    budgets: budgetRows,
  };
}

async function trends(userId, { months = 6 } = {}) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
  const rows = await Transaction.aggregate([
    { $match: { user: oid(userId), date: { $gte: start } } },
    {
      $group: {
        _id: { y: { $year: "$date" }, m: { $month: "$date" }, kind: "$kind" },
        total: { $sum: "$amount" },
      },
    },
  ]);

  const series = [];
  for (let i = 0; i < months; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1) + i, 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const income = rows.find((r) => r._id.y === y && r._id.m === m && r._id.kind === "income")?.total || 0;
    const expense = rows.find((r) => r._id.y === y && r._id.m === m && r._id.kind === "expense")?.total || 0;
    series.push({
      month: d.toLocaleDateString(undefined, { month: "short", year: "2-digit" }),
      income,
      expense,
      net: income - expense,
    });
  }
  return series;
}

module.exports = {
  listTransactions,
  getTransaction: txBase.getById,
  createTransaction,
  updateTransaction,
  removeTransaction,
  listBudgets,
  upsertBudget,
  updateBudget,
  removeBudget,
  listRecurring,
  createRecurring,
  updateRecurring,
  removeRecurring,
  runRecurring,
  summary,
  trends,
};
