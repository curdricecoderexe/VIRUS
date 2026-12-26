"use strict";

/**
 * Global-search provider registrations. Required once at boot (from
 * routes/index.js). Each feature phase adds a file here and a require below.
 */
require("./project.search"); // phase 6
require("./task.search"); // phase 7
require("./notes.search"); // phase 10
require("./files.search"); // phase 11
require("./calendar.search"); // phase 12
require("./bookmark.search"); // phase 14
require("./contact.search"); // phase 15
require("./prompt.search"); // phase 17

module.exports = {};
