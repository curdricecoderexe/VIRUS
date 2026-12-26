"use strict";

const User = require("../models/User");
const ApiError = require("../utils/ApiError");

/** Upload/replace my E2E chat public key. The private key never reaches the server. */
async function updateChatKey(userId, chatPublicKey) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound("User not found");
  user.chatPublicKey = chatPublicKey;
  await user.save();
  return user;
}

module.exports = { updateChatKey };
