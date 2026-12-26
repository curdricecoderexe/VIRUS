"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/chat.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/chat.validators");

const conversations = Router();
conversations.use(authenticate);

conversations.get("/", ctrl.listConversations);
conversations.post("/", validate({ body: v.conversationCreate }), ctrl.startConversation);
conversations.get(
  "/:id/messages",
  validate({ params: idParam, query: v.messageQuery }),
  ctrl.listMessages
);
conversations.post(
  "/:id/messages",
  validate({ params: idParam, body: v.messageCreate }),
  ctrl.sendMessage
);

module.exports = { conversations };
