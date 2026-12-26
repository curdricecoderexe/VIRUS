"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/life.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const v = require("../validators/life.validators");

const router = Router();
router.use(authenticate);

router.get("/today", validate({ query: v.todayQuery }), ctrl.today);
router.get("/days", validate({ query: v.rangeQuery }), ctrl.days);
router.put("/days/:date", validate({ params: v.dateParam, body: v.dayUpdate }), ctrl.updateDay);
router.get("/overview", validate({ query: v.overviewQuery }), ctrl.overview);
router.get("/profile", ctrl.profile);
router.patch("/profile", validate({ body: v.profileUpdate }), ctrl.updateProfile);
router.post("/wheel", validate({ body: v.wheelCreate }), ctrl.addWheel);
router.get("/galaxy", ctrl.galaxy);
router.get("/brain", ctrl.brain);
router.get("/brain/analytics", ctrl.analytics);
router.get("/recap", ctrl.recap);

module.exports = router;
