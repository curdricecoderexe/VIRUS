"use strict";

const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const ApiError = require("../utils/ApiError");
const connectionService = require("./connection.service");
const notifications = require("./notification.service");
const { paginatedList } = require("../utils/query");

const PARTICIPANT_SELECT = "name email avatarUrl chatPublicKey";

async function listConversations(userId) {
  return Conversation.find({ participants: userId })
    .sort("-lastMessageAt")
    .populate({ path: "participants", select: PARTICIPANT_SELECT });
}

/** 404 (not 403) on non-membership — don't reveal a conversation exists. */
async function getConversationForUser(userId, id) {
  const convo = await Conversation.findOne({ _id: id, participants: userId }).populate({
    path: "participants",
    select: PARTICIPANT_SELECT,
  });
  if (!convo) throw ApiError.notFound("Conversation not found");
  return convo;
}

/** Find-or-create the 1:1 conversation with `peerUserId` — requires an accepted Connection first. */
async function startConversation(userId, peerUserId) {
  if (String(peerUserId) === String(userId)) {
    throw ApiError.badRequest("You can't message yourself");
  }
  const connected = await connectionService.isConnected(userId, peerUserId);
  if (!connected) throw ApiError.forbidden("Connect with this user first");

  const pairKey = Conversation.pairKeyFor(userId, peerUserId);
  let convo = await Conversation.findOne({ pairKey });
  if (!convo) {
    convo = await Conversation.create({
      participants: [userId, peerUserId],
      pairKey,
    });
  }
  return convo.populate({ path: "participants", select: PARTICIPANT_SELECT });
}

async function listMessages(userId, conversationId, query = {}) {
  await getConversationForUser(userId, conversationId); // membership check
  return paginatedList(Message, {
    baseFilter: { conversation: conversationId },
    query,
    defaultSort: "createdAt",
  });
}

/** Persists ciphertext, bumps the conversation, notifies the peer. Socket
 *  emission is the controller's job — this stays transport-agnostic. */
async function sendMessage(userId, conversationId, { ciphertext, nonce }) {
  const convo = await getConversationForUser(userId, conversationId);

  const msg = await Message.create({
    conversation: conversationId,
    sender: userId,
    ciphertext,
    nonce,
  });

  convo.lastMessageAt = msg.createdAt;
  await convo.save();

  const peer = convo.participants.find((p) => String(p.id) !== String(userId));
  if (peer) {
    await notifications.deliver({
      user: peer.id,
      title: "New message",
      body: "You have a new encrypted message.",
      relatedType: "Conversation",
      relatedId: convo._id,
    });
  }

  return msg;
}

module.exports = {
  listConversations,
  getConversationForUser,
  startConversation,
  listMessages,
  sendMessage,
};
