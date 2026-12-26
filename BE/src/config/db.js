"use strict";

const mongoose = require("mongoose");
const env = require("./env");
const logger = require("../utils/logger");

mongoose.set("strictQuery", true);

let connected = false;

async function connectDB() {
  if (connected) return mongoose.connection;

  mongoose.connection.on("connected", () => {
    connected = true;
    logger.info("MongoDB connected");
  });
  mongoose.connection.on("disconnected", () => {
    connected = false;
    logger.warn("MongoDB disconnected");
  });
  mongoose.connection.on("error", (err) => {
    logger.error({ err }, "MongoDB connection error");
  });

  await mongoose.connect(env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
    autoIndex: !env.isProd, // build indexes in dev/test; manage explicitly in prod
  });

  return mongoose.connection;
}

async function disconnectDB() {
  if (!connected) return;
  await mongoose.disconnect();
  connected = false;
}

module.exports = { connectDB, disconnectDB, mongoose };
