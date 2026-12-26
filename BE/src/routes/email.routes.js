"use strict";

const { Router } = require("express");
const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/ApiResponse");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { idParam } = require("../validators/common.validators");
const { paginatedList } = require("../utils/query");
const ApiError = require("../utils/ApiError");
const EmailThread = require("../models/EmailThread");

const router = Router();
router.use(authenticate);

const getThread = async (userId, id) => {
  const t = await EmailThread.findOne({ _id: id, user: userId });
  if (!t) throw ApiError.notFound("Thread not found — connect Gmail and sync first");
  return t;
};

router.get(
  "/threads",
  asyncHandler(async (req, res) => {
    const { items, meta } = await paginatedList(EmailThread, {
      baseFilter: { user: req.user.id },
      query: req.query,
      searchFields: ["subject", "from", "snippet"],
      defaultSort: "-date",
    });
    return ok(res, { threads: items }, "Threads", { meta });
  })
);

router.get(
  "/threads/:id",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => ok(res, { thread: await getThread(req.user.id, req.params.id) }, "Thread"))
);

const toggle = (field) =>
  asyncHandler(async (req, res) => {
    const t = await getThread(req.user.id, req.params.id);
    t[field] = !t[field];
    await t.save();
    return ok(res, { thread: t }, `${field} toggled`);
  });

router.post("/threads/:id/important", validate({ params: idParam }), toggle("important"));
router.post("/threads/:id/followup", validate({ params: idParam }), toggle("followUp"));

router.post(
  "/threads/:id/summarize",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const t = await getThread(req.user.id, req.params.id);
    // Snippet-based placeholder — LLM summaries connect with the agent system (phase 20).
    t.summary = t.snippet ? `${t.snippet.slice(0, 280)}…` : "Nothing to summarise yet.";
    await t.save();
    return ok(res, { thread: t, pending: true }, "Summary (heuristic)");
  })
);

router.post(
  "/threads/:id/extract-tasks",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const t = await getThread(req.user.id, req.params.id);
    return ok(
      res,
      {
        pending: true,
        note: "Task extraction from email connects with the agent system (phase 20).",
        candidate: t.subject ? `Follow up: ${t.subject}` : null,
      },
      "Extract tasks (stub)"
    );
  })
);

module.exports = router;
