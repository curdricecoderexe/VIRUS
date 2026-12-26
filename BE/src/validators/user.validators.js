"use strict";

const { z } = require("zod");

const chatKeyUpdate = z.object({
  chatPublicKey: z.string().trim().min(32).max(200),
});

module.exports = { chatKeyUpdate };
