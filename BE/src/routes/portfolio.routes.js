"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/portfolio.controller");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam, listQuery } = require("../validators/common.validators");
const v = require("../validators/portfolio.validators");

const router = Router();

// ── Public (no auth) ─────────────────────────────────────
router.get(
  "/public/:handle",
  validate({ params: v.handleParam }),
  ctrl.publicPortfolio
);

// ── Everything below requires auth ───────────────────────
router.use(authenticate);

router.get("/profile", ctrl.getProfile);
router.put("/profile", validate({ body: v.profileUpdate }), ctrl.updateProfile);

const mount = (path, c, createSchema, updateSchema) => {
  router.get(`/${path}`, validate({ query: listQuery }), c.list);
  router.post(`/${path}`, validate({ body: createSchema }), c.create);
  router.get(`/${path}/:id`, validate({ params: idParam }), c.getOne);
  router.patch(
    `/${path}/:id`,
    validate({ params: idParam, body: updateSchema }),
    c.update
  );
  router.delete(`/${path}/:id`, validate({ params: idParam }), c.remove);
};

mount("skills", ctrl.skills, v.skillCreate, v.skillUpdate);
mount("experience", ctrl.experience, v.experienceCreate, v.experienceUpdate);
mount("education", ctrl.education, v.educationCreate, v.educationUpdate);
mount("achievements", ctrl.achievements, v.achievementCreate, v.achievementUpdate);

module.exports = router;
