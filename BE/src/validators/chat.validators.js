"use strict";

const { z } = require("zod");
const { listQuery, objectId } = require("./common.validators");

const conversationCreate = z.object({
  peerUserId: objectId,
});

const messageCreate = z.object({
  ciphertext: z.string().min(1).max(20000),
  nonce: z.string().min(1).max(100),
});

const messageQuery = listQuery.extend({});

module.exports = { conversationCreate, messageCreate, messageQuery };
