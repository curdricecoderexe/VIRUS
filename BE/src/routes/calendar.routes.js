"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/calendar.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/calendar.validators");

const router = Router();
router.use(authenticate);

router.get("/agenda", validate({ query: v.agendaQuery }), ctrl.agenda);

router.get("/events", validate({ query: v.listQuery }), ctrl.listEvents);
router.post("/events", validate({ body: v.create }), ctrl.createEvent);
router.get("/events/:id", validate({ params: idParam }), ctrl.getEvent);
router.patch(
  "/events/:id",
  validate({ params: idParam, body: v.update, query: v.scopeQuery }),
  ctrl.updateEvent
);
router.delete(
  "/events/:id",
  validate({ params: idParam, query: v.scopeQuery }),
  ctrl.deleteEvent
);

module.exports = router;
