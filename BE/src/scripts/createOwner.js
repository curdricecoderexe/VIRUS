"use strict";

/**
 * Seed (or update) the single-owner account.
 *
 *   npm --prefix BE run create:owner
 *
 * Reads OWNER_EMAIL / OWNER_PASSWORD / OWNER_NAME from BE/.env, or accepts
 * flags:  node src/scripts/createOwner.js --email you@x.com --password ... --name "You"
 *
 * Safe to re-run: if the owner exists, it updates name/password instead of
 * creating a duplicate.
 */

const env = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");
const logger = require("../utils/logger");
const User = require("../models/User");

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const email = (arg("email") || env.OWNER_EMAIL || "").toLowerCase().trim();
  const password = arg("password") || env.OWNER_PASSWORD || "";
  const name = arg("name") || env.OWNER_NAME || "Owner";

  if (!email || !password) {
    logger.error(
      "Set OWNER_EMAIL and OWNER_PASSWORD in BE/.env, or pass --email/--password."
    );
    process.exit(1);
  }
  if (password.length < 10) {
    logger.error("OWNER_PASSWORD must be at least 10 characters.");
    process.exit(1);
  }

  await connectDB();

  let user = await User.findOne({ email }).select("+passwordHash");
  if (user) {
    user.name = name;
    user.role = "owner";
    user.status = "active";
    await user.setPassword(password);
    await user.save();
    logger.info({ email }, "Owner account updated");
  } else {
    const anyUser = await User.estimatedDocumentCount();
    user = new User({ email, name, role: "owner", status: "active" });
    await user.setPassword(password);
    await user.save();
    logger.info(
      { email, firstAccount: anyUser === 0 },
      "Owner account created"
    );
  }

  await disconnectDB();
  process.exit(0);
}

main().catch((err) => {
  logger.error({ err }, "createOwner failed");
  process.exit(1);
});
