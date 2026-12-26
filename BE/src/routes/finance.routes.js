"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/finance.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/finance.validators");

const router = Router();
router.use(authenticate);

router.get("/summary", validate({ query: v.rangeQuery }), ctrl.summary);
router.get("/trends", validate({ query: v.trendsQuery }), ctrl.trends);

router.get("/categories", ctrl.listCategories);
router.post("/categories", ctrl.createCategory);

router.get("/income", validate({ query: v.txQuery }), ctrl.listIncome);
router.post("/income", validate({ body: v.txCreate }), ctrl.createIncome);
router.get("/expense", validate({ query: v.txQuery }), ctrl.listExpense);
router.post("/expense", validate({ body: v.txCreate }), ctrl.createExpense);

router.patch("/transactions/:id", validate({ params: idParam, body: v.txUpdate }), ctrl.updateTx);
router.delete("/transactions/:id", validate({ params: idParam }), ctrl.removeTx);

router.get("/budgets", ctrl.listBudgets);
router.post("/budgets", validate({ body: v.budget }), ctrl.createBudget);
router.patch("/budgets/:id", validate({ params: idParam, body: v.budgetUpdate }), ctrl.updateBudget);
router.delete("/budgets/:id", validate({ params: idParam }), ctrl.removeBudget);

router.get("/recurring", ctrl.listRecurring);
router.post("/recurring", validate({ body: v.recurring }), ctrl.createRecurring);
router.patch("/recurring/:id", validate({ params: idParam, body: v.recurringUpdate }), ctrl.updateRecurring);
router.delete("/recurring/:id", validate({ params: idParam }), ctrl.removeRecurring);
router.post("/recurring/:id/run", validate({ params: idParam }), ctrl.runRecurring);

module.exports = router;
