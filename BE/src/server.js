"use strict";

const http = require("http");
const app = require("./app");
const env = require("./config/env");
const logger = require("./utils/logger");
const { connectDB, disconnectDB } = require("./config/db");
const { initSocket } = require("./realtime/socket");

let server;

async function start() {
  try {
    await connectDB();
  } catch (err) {
    logger.error({ err }, "Failed to connect to MongoDB — is MONGO_URI reachable?");
    process.exit(1);
  }

  server = http.createServer(app);
  const io = initSocket(server);
  app.set("io", io);

  server.listen(env.PORT, () => {
    logger.info(`PersonalOS API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      logger.error(`Port ${env.PORT} is already in use — another server is running.`);
    } else {
      logger.error({ err }, "HTTP server error");
    }
    process.exit(1);
  });
}

async function shutdown(signal) {
  logger.info(`${signal} received — shutting down`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

["SIGINT", "SIGTERM"].forEach((sig) =>
  process.on(sig, () => shutdown(sig).catch(() => process.exit(1)))
);

process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "Unhandled promise rejection");
});
process.on("uncaughtException", (err) => {
  logger.error({ err }, "Uncaught exception — exiting");
  process.exit(1);
});

start();

module.exports = { app };
