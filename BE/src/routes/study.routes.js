"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/study.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/study.validators");

const router = Router();
router.use(authenticate);

router.get("/analytics", validate({ query: v.analyticsQuery }), ctrl.analytics);
router.get("/subjects", ctrl.subjects);

router.get("/topics/tree", ctrl.topicTree);
router.post("/topics", validate({ body: v.topicCreate }), ctrl.topicCreate);
router.post("/topics/import", validate({ body: v.topicImport }), ctrl.topicImport);
router.patch("/topics/:id", validate({ params: idParam, body: v.topicUpdate }), ctrl.topicUpdate);
router.delete("/topics/:id", validate({ params: idParam }), ctrl.topicRemove);

router.get("/sessions", validate({ query: v.sessionQuery }), ctrl.sessions.list);
router.post("/sessions", validate({ body: v.sessionCreate }), ctrl.sessions.create);
router.patch("/sessions/:id", validate({ params: idParam, body: v.sessionUpdate }), ctrl.sessions.update);
router.delete("/sessions/:id", validate({ params: idParam }), ctrl.sessions.remove);

router.get("/tasks", validate({ query: v.taskQuery }), ctrl.tasks.list);
router.post("/tasks", validate({ body: v.taskCreate }), ctrl.tasks.create);
router.patch("/tasks/:id", validate({ params: idParam, body: v.taskUpdate }), ctrl.tasks.update);
router.post("/tasks/:id/pomodoro", validate({ params: idParam }), ctrl.addPomodoro);
router.delete("/tasks/:id", validate({ params: idParam }), ctrl.tasks.remove);

module.exports = router;
