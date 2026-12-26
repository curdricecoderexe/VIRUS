"use strict";

const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const env = require("../config/env");
const BaseStorage = require("./BaseStorage");

/**
 * Disk-backed storage. `key` is a POSIX-style relative path (e.g.
 * `<userId>/<uuid>.png`) resolved under `UPLOAD_DIR`. Directory traversal is
 * blocked — a resolved path must stay inside the root.
 */
class LocalStorage extends BaseStorage {
  constructor() {
    super();
    this.root = path.isAbsolute(env.UPLOAD_DIR)
      ? env.UPLOAD_DIR
      : path.resolve(process.cwd(), env.UPLOAD_DIR);
  }

  _resolve(key) {
    const full = path.resolve(this.root, key);
    if (full !== this.root && !full.startsWith(this.root + path.sep)) {
      throw new Error("storage: key escapes root");
    }
    return full;
  }

  async save(buffer, { key }) {
    const full = this._resolve(key);
    await fsp.mkdir(path.dirname(full), { recursive: true });
    await fsp.writeFile(full, buffer);
    return { key, bucket: "" };
  }

  async read(key) {
    return fsp.readFile(this._resolve(key));
  }

  stream(key) {
    return fs.createReadStream(this._resolve(key));
  }

  async remove(key) {
    await fsp.rm(this._resolve(key), { force: true });
  }

  async exists(key) {
    try {
      await fsp.access(this._resolve(key));
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = LocalStorage;
