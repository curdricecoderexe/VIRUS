"use strict";

const crypto = require("crypto");
const Meeting = require("../models/Meeting");
const calendarService = require("./calendar.service");
const { crudService } = require("../utils/crud");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");

/** In-app call room (pages/MeetingRoom.jsx) on the first allowed client origin. */
const roomUrl = (slug) => `${env.corsOrigins[0] || "http://localhost:5173"}/meet/${slug}`;

const base = crudService(Meeting, {
  searchFields: ["title", "notes"],
  defaultSort: "scheduledAt",
  activity: { create: "meeting.created", update: "meeting.updated" },
  titleField: "title",
});

function generateRoomSlug() {
  return crypto.randomBytes(9).toString("base64url");
}

/** Schedule a meeting and generate its video room + a linked CalendarEvent. */
async function create(userId, data) {
  const roomSlug = generateRoomSlug();
  const scheduledAt = new Date(data.scheduledAt);
  const durationMinutes = data.durationMinutes || 30;
  const end = new Date(scheduledAt.getTime() + durationMinutes * 60000);
  const joinUrl = roomUrl(roomSlug);

  const meeting = await Meeting.create({
    ...data,
    scheduledAt,
    durationMinutes,
    roomSlug,
    user: userId,
  });

  const calendarEvent = await calendarService.create(userId, {
    title: meeting.title,
    description: meeting.description || "",
    location: joinUrl,
    conferenceUrl: joinUrl,
    start: scheduledAt,
    end,
  });

  meeting.calendarEvent = calendarEvent._id;
  await meeting.save();

  return meeting;
}

/** Deleting a meeting also removes its linked CalendarEvent — no orphan "Join" entry left on the calendar. */
async function remove(userId, id) {
  const meeting = await base.getById(userId, id);
  if (meeting.calendarEvent) {
    await calendarService.remove(userId, meeting.calendarEvent).catch(() => {});
  }
  await meeting.deleteOne();
  return true;
}

/** Public-to-signed-in-users room info, for anyone holding the link. */
async function room(slug) {
  const m = await Meeting.findOne({ roomSlug: slug }).populate({ path: "user", select: "name avatarUrl" });
  if (!m) throw ApiError.notFound("Meeting room not found");
  return {
    title: m.title,
    roomSlug: m.roomSlug,
    scheduledAt: m.scheduledAt,
    durationMinutes: m.durationMinutes,
    host: m.user ? { id: m.user.id, name: m.user.name, avatarUrl: m.user.avatarUrl || "" } : null,
    joinUrl: roomUrl(m.roomSlug),
  };
}

module.exports = { ...base, create, remove, room, roomUrl };
