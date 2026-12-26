"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/integration.controller");
const { authenticate } = require("../middleware/auth");

const router = Router();

// OAuth redirect target — identity comes from the signed `state`, not a session.
router.get("/callback", ctrl.callback);

router.use(authenticate);
router.get("/", ctrl.list);
router.post("/:provider/connect", ctrl.connect);
router.post("/:provider/sync", ctrl.sync);
router.delete("/:provider", ctrl.disconnect);

module.exports = router;
