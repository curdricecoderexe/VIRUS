"use strict";

const { Router } = require("express");
const { z } = require("zod");
const ctrl = require("../controllers/assistant.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { aiLimiter } = require("../middleware/rateLimiter");

const router = Router();
router.use(authenticate);

const chatBody = z.object({
  message: z.string().trim().min(1).max(4000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(8000),
      })
    )
    .max(40)
    .optional(),
});

router.get("/briefing", ctrl.briefing);
router.get("/suggestions", ctrl.suggestions);
router.post("/chat", aiLimiter, validate({ body: chatBody }), ctrl.chat);

module.exports = router;
