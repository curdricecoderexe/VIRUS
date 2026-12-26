"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/contact.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/contact.validators");

const contacts = Router();
contacts.use(authenticate);
contacts.get("/", validate({ query: v.contactQuery }), ctrl.list);
contacts.post("/", validate({ body: v.contactCreate }), ctrl.create);
contacts.get("/:id", validate({ params: idParam }), ctrl.getOne);
contacts.patch("/:id", validate({ params: idParam, body: v.contactUpdate }), ctrl.update);
contacts.delete("/:id", validate({ params: idParam }), ctrl.remove);

const interactions = Router();
interactions.use(authenticate);
interactions.get("/timeline", ctrl.timeline);
interactions.get("/", validate({ query: v.interactionQuery }), ctrl.listInteractions);
interactions.post("/", validate({ body: v.interactionCreate }), ctrl.createInteraction);
interactions.patch(
  "/:id",
  validate({ params: idParam, body: v.interactionUpdate }),
  ctrl.updateInteraction
);
interactions.delete("/:id", validate({ params: idParam }), ctrl.removeInteraction);

module.exports = { contacts, interactions };
