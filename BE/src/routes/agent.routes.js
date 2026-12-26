"use strict";

const { Router } = require("express");
const { z } = require("zod");
const ctrl = require("../controllers/agent.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { aiLimiter } = require("../middleware/rateLimiter");
const { idParam } = require("../validators/common.validators");
const { ALL: ALL_PERMS } = require("../agents/permissions");

const router = Router();
router.use(authenticate);

const keyParam = z.object({ key: z.string().min(1).max(40) });
const patchBody = z.object({
  enabled: z.boolean().optional(),
  permissions: z.array(z.enum(ALL_PERMS)).max(15).optional(),
  config: z
    .object({
      model: z.string().max(60).optional(),
      temperature: z.coerce.number().min(0).max(1).optional(),
      extraInstructions: z.string().max(4000).optional(),
    })
    .optional(),
});
const runBody = z.object({ input: z.string().max(4000).optional() });

router.get("/", ctrl.list);
router.get("/executions/:id", validate({ params: idParam }), ctrl.execution);
router.get("/:key", validate({ params: keyParam }), ctrl.getOne);
router.patch("/:key", validate({ params: keyParam, body: patchBody }), ctrl.patch);
router.post("/:key/run", aiLimiter, validate({ params: keyParam, body: runBody }), ctrl.run);
router.get("/:key/executions", validate({ params: keyParam }), ctrl.executions);

module.exports = router;
