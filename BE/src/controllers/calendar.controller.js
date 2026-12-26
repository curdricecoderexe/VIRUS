"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { ok, created, noContent } = require("../utils/ApiResponse");
const calendarService = require("../services/calendar.service");

const listEvents = asyncHandler(async (req, res) => {
  const { from, to } = req.validatedQuery;
  const events = await calendarService.listEvents(req.user.id, { from, to });
  return ok(res, { events }, "Calendar events");
});

const getEvent = asyncHandler(async (req, res) => {
  const ev = await calendarService.getById(req.user.id, req.params.id);
  return ok(res, { event: ev }, "Event");
});

const createEvent = asyncHandler(async (req, res) => {
  const ev = await calendarService.create(req.user.id, req.body);
  return created(res, { event: ev }, "Event created");
});

const updateEvent = asyncHandler(async (req, res) => {
  const { occurrenceStart, ...data } = req.body;
  const scope = req.validatedQuery?.scope || "all";
  const ev = await calendarService.update(
    req.user.id,
    req.params.id,
    data,
    scope,
    occurrenceStart || req.validatedQuery?.occurrenceStart
  );
  return ok(res, { event: ev }, "Event updated");
});

const deleteEvent = asyncHandler(async (req, res) => {
  const q = req.validatedQuery || {};
  await calendarService.remove(req.user.id, req.params.id, q.scope || "all", q.occurrenceStart);
  return noContent(res);
});

const agenda = asyncHandler(async (req, res) => {
  const items = await calendarService.agenda(req.user.id, req.validatedQuery || {});
  return ok(res, { agenda: items }, "Agenda");
});

module.exports = { listEvents, getEvent, createEvent, updateEvent, deleteEvent, agenda };
