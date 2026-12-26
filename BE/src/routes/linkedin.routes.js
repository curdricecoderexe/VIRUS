"use strict";

const { Router } = require("express");
const { z } = require("zod");
const asyncHandler = require("../utils/asyncHandler");
const { ok, created, noContent } = require("../utils/ApiResponse");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const service = require("../services/linkedin.service");

const router = Router();
router.use(authenticate);

const num = z.coerce.number().min(0).max(1e7).optional();
const profileBody = z.object({
  headline: z.string().max(300).optional(),
  url: z.string().max(500).optional(),
  followers: num,
  connections: num,
  ssi: z.coerce.number().min(0).max(100).optional(),
  goals: z.string().max(2000).optional(),
});
const itemBody = z.object({
  title: z.string().max(300).optional(),
  body: z.string().max(20000).optional(),
  hook: z.string().max(500).optional(),
  notes: z.string().max(5000).optional(),
  tags: z.array(z.string().trim().max(40)).max(30).optional(),
  status: z.string().max(20).optional(),
  scheduledFor: z.union([z.string(), z.date()]).nullish(),
  idea: z.string().regex(/^[a-f\d]{24}$/i).nullish(),
});

router.get("/profile", asyncHandler(async (req, res) =>
  ok(res, { profile: await service.getProfile(req.user.id) }, "LinkedIn profile")
));
router.put("/profile", validate({ body: profileBody }), asyncHandler(async (req, res) =>
  ok(res, { profile: await service.updateProfile(req.user.id, req.body) }, "Profile updated")
));

for (const [path, kind] of [["content-ideas", "idea"], ["post-drafts", "draft"]]) {
  router.get(`/${path}`, asyncHandler(async (req, res) =>
    ok(res, { items: await service.listItems(req.user.id, kind) }, path)
  ));
  router.post(`/${path}`, validate({ body: itemBody }), asyncHandler(async (req, res) =>
    created(res, { item: await service.createItem(req.user.id, kind, req.body) }, "Created")
  ));
  router.patch(`/${path}/:id`, validate({ params: idParam, body: itemBody }), asyncHandler(async (req, res) =>
    ok(res, { item: await service.updateItem(req.user.id, req.params.id, req.body) }, "Updated")
  ));
  router.delete(`/${path}/:id`, validate({ params: idParam }), asyncHandler(async (req, res) => {
    await service.removeItem(req.user.id, req.params.id);
    return noContent(res);
  }));
}

module.exports = router;
