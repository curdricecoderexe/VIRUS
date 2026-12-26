"use strict";

const crypto = require("crypto");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const compression = require("compression");
const hpp = require("hpp");
const pinoHttp = require("pino-http");

const env = require("./config/env");
const logger = require("./utils/logger");
const { mongoSanitize } = require("./utils/sanitize");
const { globalLimiter } = require("./middleware/rateLimiter");
const csrfProtection = require("./middleware/csrf");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");
const apiRouter = require("./routes");

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", env.TRUST_PROXY);

// ── Request id + structured logging ─────────────────────
app.use(
  pinoHttp({
    logger,
    genReqId: (req, res) => {
      const id = req.headers["x-request-id"] || crypto.randomUUID();
      res.setHeader("x-request-id", id);
      return id;
    },
    autoLogging: { ignore: (req) => req.url === "/api/health" },
  })
);
app.use((req, _res, next) => {
  req.id = req.id || crypto.randomUUID();
  next();
});

// ── Security headers ────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: env.isProd ? undefined : false,
  })
);

// ── CORS (credentialed, origin allowlist) ───────────────
// In dev, Vite may land on 5173, 5174, … depending on what's free — accept any
// loopback origin so a shifted port doesn't turn every API call into a 500.
const LOOPBACK_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true); // curl / server-to-server
      if (env.corsOrigins.includes(origin)) return cb(null, true);
      if (!env.isProd && LOOPBACK_ORIGIN.test(origin)) return cb(null, true);
      return cb(null, false); // reject without throwing a 500
    },
    credentials: true,
    exposedHeaders: ["x-request-id"],
  })
);

// ── Body parsing ───────────────────────────────────────
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// ── Hardening ──────────────────────────────────────────
app.use(hpp());
app.use(mongoSanitize);
app.use(compression());

// ── Rate limiting ──────────────────────────────────────
app.use("/api", globalLimiter);

// ── CSRF (double-submit cookie; only enforced for cookie-auth mutations) ──
app.use(csrfProtection);

// ── Routes ─────────────────────────────────────────────
app.get("/", (_req, res) =>
  res.json({ success: true, message: "PersonalOS API", data: { docs: "/api/health" } })
);
app.use("/api", apiRouter);

// ── 404 + centralised error handler ────────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;
