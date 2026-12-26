"use strict";

const env = require("./env");
const { connectDB, disconnectDB, mongoose } = require("./db");

module.exports = { env, connectDB, disconnectDB, mongoose };
