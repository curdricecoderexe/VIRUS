"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/user.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const v = require("../validators/user.validators");

const router = Router();
router.use(authenticate);

router.patch("/me/chat-key", validate({ body: v.chatKeyUpdate }), ctrl.updateChatKey);

module.exports = router;
