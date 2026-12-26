"use strict";

const env = require("../config/env");
const LocalStorage = require("./local.driver");

/**
 * Storage driver registry. New drivers register here; the active one is chosen
 * by `STORAGE_DRIVER` (default `local`). Only `local` is implemented so far.
 */
const drivers = {
  local: () => new LocalStorage(),
};

let active = null;

function getStorage() {
  if (active) return active;
  const make = drivers[env.STORAGE_DRIVER];
  if (!make) throw new Error(`storage: unknown driver "${env.STORAGE_DRIVER}"`);
  active = make();
  active.driverName = env.STORAGE_DRIVER;
  return active;
}

function registerDriver(name, factory) {
  drivers[name] = factory;
}

module.exports = { getStorage, registerDriver };
