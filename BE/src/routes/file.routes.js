"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/file.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const upload = require("../middleware/upload");
const { idParam } = require("../validators/common.validators");
const v = require("../validators/file.validators");

const router = Router();

// Public portfolio images: no auth, only files uploaded with public=true.
router.get("/public/:id", ctrl.publicImage);

router.use(authenticate);

router.get("/folders", ctrl.folders);

router.get("/", validate({ query: v.query }), ctrl.list);
router.post("/", upload.single("file"), validate({ body: v.uploadMeta }), ctrl.upload);

router.get("/:id", validate({ params: idParam }), ctrl.getOne);
router.get("/:id/download", validate({ params: idParam }), ctrl.download);
router.get("/:id/preview", validate({ params: idParam }), ctrl.preview);
router.patch("/:id", validate({ params: idParam, body: v.update }), ctrl.update);
router.post("/:id/archive", validate({ params: idParam, body: v.archive }), ctrl.archive);
router.delete("/:id", validate({ params: idParam }), ctrl.remove);

module.exports = router;
