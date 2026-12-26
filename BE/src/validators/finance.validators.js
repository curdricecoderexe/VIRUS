"use strict";

const { z } = require("zod");
const { BUDGET_PERIOD, RECURRENCE_FREQ } = require("../constants");
const { listQuery, objectId } = require("./common.validators");

const dateish = z.union([z.string(), z.date()]);
const amount = z.coerce.number().min(0).max(1e12);

const txCreate = z.object({
  amount,
  currency: z.string().trim().length(3).optional(),
  date: dateish.optional(),
  category: objectId.nullish(),
  notes: z.string().max(2000).optional(),
  merchant: z.string().max(200).optional(),
  source: z.string().max(200).optional(),
  paymentMethod: z.string().max(80).optional(),
  tags: z.array(z.string().trim().max(40)).max(30).optional(),
});
const txUpdate = txCreate.partial();

const txQuery = listQuery.extend({
  from: dateish.optional(),
  to: dateish.optional(),
  category: z.string().optional(),
  tag: z.string().optional(),
});

const budget = z.object({
  category: objectId,
  period: z.enum(BUDGET_PERIOD).optional(),
  amount,
  startDate: dateish.optional(),
  active: z.boolean().optional(),
});
const budgetUpdate = budget.partial();

const recurring = z.object({
  kind: z.enum(["income", "expense"]),
  label: z.string().trim().min(1).max(160),
  amount,
  currency: z.string().trim().length(3).optional(),
  category: objectId.nullish(),
  notes: z.string().max(2000).optional(),
  merchant: z.string().max(200).optional(),
  source: z.string().max(200).optional(),
  paymentMethod: z.string().max(80).optional(),
  frequency: z.enum(RECURRENCE_FREQ).optional(),
  interval: z.coerce.number().int().min(1).max(365).optional(),
  nextRunOn: dateish.optional(),
  active: z.boolean().optional(),
});
const recurringUpdate = recurring.partial();

const rangeQuery = z.object({ from: dateish.optional(), to: dateish.optional() });
const trendsQuery = z.object({ months: z.coerce.number().int().min(1).max(24).optional() });

module.exports = {
  txCreate,
  txUpdate,
  txQuery,
  budget,
  budgetUpdate,
  recurring,
  recurringUpdate,
  rangeQuery,
  trendsQuery,
};
