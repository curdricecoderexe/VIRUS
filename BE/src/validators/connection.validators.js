"use strict";

const { z } = require("zod");
const { CONNECTION_STATUS } = require("../constants");
const { listQuery } = require("./common.validators");

const connectionCreate = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
});

const connectionRespond = z.object({
  status: z.enum(CONNECTION_STATUS),
});

const connectionQuery = listQuery.extend({
  status: z.enum(CONNECTION_STATUS).optional(),
});

module.exports = { connectionCreate, connectionRespond, connectionQuery };
