"use strict";

const { Router } = require("express");
const mongoose = require("mongoose");
const { ok } = require("../utils/ApiResponse");

const router = Router();

const STATES = ["disconnected", "connected", "connecting", "disconnecting"];

router.get("/", (req, res) => {
  const db = STATES[mongoose.connection.readyState] || "unknown";
  return ok(
    res,
    {
      status: "ok",
      uptime: Math.round(process.uptime()),
      db,
      timestamp: new Date().toISOString(),
    },
    "PersonalOS API is healthy"
  );
});

module.exports = router;
