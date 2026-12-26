"use strict";

const cookie = require("cookie");

// cookie v2 renamed parse → parseCookie; support both.
const parseCookies = cookie.parseCookie || cookie.parse;
const { Server } = require("socket.io");
const env = require("../config/env");
const logger = require("../utils/logger");
const { verifyAccessToken, ACCESS_COOKIE } = require("../middleware/auth");
const Conversation = require("../models/Conversation");
const Meeting = require("../models/Meeting");
const User = require("../models/User");
const { connectedIds } = require("../utils/shareable");

/** userId -> number of open sockets (tabs). */
const online = new Map();
/** roomSlug -> Map(socketId -> { userId, name, mic, cam, screen, hand, joinedAt }) */
const rooms = new Map();
const SLUG = /^[A-Za-z0-9_-]{6,40}$/;
const clip = (v, n) => String(v ?? "").slice(0, n);

const LOOPBACK_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

/**
 * Push-only realtime layer — messages are still created via the normal
 * authenticated REST path (chat.controller.sendMessage persists first, then
 * emits here). Sockets exist so an open chat tab updates live; losing the
 * socket never loses data, it just falls back to a page reload / the
 * existing 60s notification poll.
 */
function initSocket(server) {
  const io = new Server(server, {
    path: "/api/socket.io",
    cors: {
      origin(origin, cb) {
        if (!origin) return cb(null, true);
        if (env.corsOrigins.includes(origin)) return cb(null, true);
        if (!env.isProd && LOOPBACK_ORIGIN.test(origin)) return cb(null, true);
        return cb(null, false);
      },
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const raw = socket.handshake.headers.cookie || "";
      const token = parseCookies(raw)[ACCESS_COOKIE];
      if (!token) return next(new Error("unauthorized"));
      const result = await verifyAccessToken(token);
      if (!result) return next(new Error("unauthorized"));
      socket.userId = result.user.id;
      next();
    } catch (err) {
      next(new Error("unauthorized"));
    }
  });

  const announce = async (userId, isOnline) => {
    try {
      for (const peer of await connectedIds(userId)) {
        io.to(`user:${peer}`).emit("presence:update", { userId: String(userId), online: isOnline });
      }
    } catch (err) {
      logger.warn({ err }, "presence announce failed");
    }
  };

  const roster = (slug) =>
    [...(rooms.get(slug) || new Map()).entries()].map(([socketId, p]) => ({ socketId, ...p }));

  function leaveRoom(socket, slug) {
    const room = rooms.get(slug);
    if (!room || !room.has(socket.id)) return;
    room.delete(socket.id);
    socket.leave(`room:${slug}`);
    socket.to(`room:${slug}`).emit("room:peer-left", { socketId: socket.id });
    if (!room.size) rooms.delete(slug);
  }

  io.on("connection", async (socket) => {
    socket.join(`user:${socket.userId}`);
    const uid = String(socket.userId);
    const before = online.get(uid) || 0;
    online.set(uid, before + 1);
    if (!before) announce(uid, true);
    try {
      const u = await User.findById(uid).select("name").lean();
      socket.userName = u?.name || "Guest";
    } catch {
      socket.userName = "Guest";
    }

    /** Which of my connections are online right now. */
    socket.on("presence:list", async (ack) => {
      if (typeof ack !== "function") return;
      try {
        const peers = await connectedIds(uid);
        ack(peers.map(String).filter((id) => online.has(id)));
      } catch {
        ack([]);
      }
    });

    socket.on("typing", ({ conversationId, typing } = {}) => {
      const roomName = `conv:${conversationId}`;
      if (!socket.rooms.has(roomName)) return; // joined only after a membership check
      socket.to(roomName).emit("typing", { conversationId, userId: uid, typing: !!typing });
    });

    /* ── meeting rooms: WebRTC mesh signalling ─────────────────────────── */
    socket.on("room:join", async ({ slug, mic = true, cam = true } = {}, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      if (!SLUG.test(String(slug || ""))) return reply({ error: "Bad room" });
      try {
        const meeting = await Meeting.findOne({ roomSlug: slug }).select("user title").lean();
        if (!meeting) return reply({ error: "Room not found" });
        if (!rooms.has(slug)) rooms.set(slug, new Map());
        const room = rooms.get(slug);
        if (room.size >= 12) return reply({ error: "Room is full (12 people max)" });
        const me = { userId: uid, name: socket.userName, mic: !!mic, cam: !!cam, screen: false, hand: false, joinedAt: Date.now() };
        const peers = roster(slug);
        room.set(socket.id, me);
        socket.join(`room:${slug}`);
        socket.data.slug = slug;
        socket.data.isHost = String(meeting.user) === uid;
        socket.to(`room:${slug}`).emit("room:peer-joined", { socketId: socket.id, ...me });
        reply({ ok: true, socketId: socket.id, peers, isHost: socket.data.isHost, hostId: String(meeting.user), title: meeting.title });
      } catch (err) {
        logger.warn({ err }, "room:join failed");
        reply({ error: "Could not join" });
      }
    });

    // Relay an SDP offer/answer or ICE candidate to one peer in the same room.
    socket.on("rtc:signal", ({ to, data } = {}) => {
      const slug = socket.data.slug;
      const room = slug && rooms.get(slug);
      if (!room || !room.has(socket.id) || !room.has(to)) return;
      io.to(to).emit("rtc:signal", { from: socket.id, data });
    });

    socket.on("room:state", (patch = {}) => {
      const slug = socket.data.slug;
      const me = slug && rooms.get(slug)?.get(socket.id);
      if (!me) return;
      for (const k of ["mic", "cam", "screen", "hand"]) if (k in patch) me[k] = !!patch[k];
      io.to(`room:${slug}`).emit("room:state", { socketId: socket.id, mic: me.mic, cam: me.cam, screen: me.screen, hand: me.hand });
    });

    socket.on("room:chat", (text) => {
      const slug = socket.data.slug;
      if (!slug || !rooms.get(slug)?.has(socket.id)) return;
      const body = clip(text, 1000).trim();
      if (!body) return;
      io.to(`room:${slug}`).emit("room:chat", { id: `${socket.id}-${Date.now()}`, socketId: socket.id, name: socket.userName, text: body, at: Date.now() });
    });

    socket.on("room:reaction", (emoji) => {
      const slug = socket.data.slug;
      if (!slug || !rooms.get(slug)?.has(socket.id)) return;
      io.to(`room:${slug}`).emit("room:reaction", { socketId: socket.id, emoji: clip(emoji, 8) });
    });

    // Host-only controls.
    socket.on("room:host", ({ action, to } = {}) => {
      const slug = socket.data.slug;
      if (!slug || !socket.data.isHost || !rooms.get(slug)?.has(socket.id)) return;
      if (action === "mute-all") socket.to(`room:${slug}`).emit("room:force", { action: "mute" });
      else if (action === "mute" && rooms.get(slug).has(to)) io.to(to).emit("room:force", { action: "mute" });
      else if (action === "remove" && rooms.get(slug).has(to)) io.to(to).emit("room:force", { action: "remove" });
      else if (action === "end") io.to(`room:${slug}`).emit("room:force", { action: "end" });
    });

    socket.on("room:leave", () => {
      if (socket.data.slug) leaveRoom(socket, socket.data.slug);
      socket.data.slug = null;
    });

    socket.on("disconnect", () => {
      if (socket.data.slug) leaveRoom(socket, socket.data.slug);
      const n = (online.get(uid) || 1) - 1;
      if (n <= 0) {
        online.delete(uid);
        announce(uid, false);
      } else online.set(uid, n);
    });

    // Join a conversation room lazily (only threads the client actually
    // opens), after confirming membership — never trust the client's claim.
    socket.on("conversation:join", async (conversationId) => {
      try {
        const isMember = await Conversation.exists({
          _id: conversationId,
          participants: socket.userId,
        });
        if (isMember) socket.join(`conv:${conversationId}`);
      } catch (err) {
        logger.warn({ err, conversationId }, "socket conversation:join failed");
      }
    });

    socket.on("conversation:leave", (conversationId) => {
      socket.leave(`conv:${conversationId}`);
    });
  });

  return io;
}

module.exports = { initSocket };
