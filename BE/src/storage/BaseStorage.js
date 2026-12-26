"use strict";

/**
 * Storage driver contract. A driver maps an opaque string `key` to stored bytes.
 * The `File` model persists only `{ driver, key, bucket }` — never the bytes.
 *
 * Implementations: `local.driver` (disk) now; `s3` / `gcs` later (phase 22+).
 */
class BaseStorage {
  /** @param {Buffer} buffer @param {{ key: string, mime?: string }} opts @returns {Promise<{ key: string, bucket?: string }>} */
  async save() {
    throw new Error("storage driver: save() not implemented");
  }

  /** @param {string} key @returns {Promise<Buffer>} */
  async read() {
    throw new Error("storage driver: read() not implemented");
  }

  /** @param {string} key @returns {import('stream').Readable} */
  stream() {
    throw new Error("storage driver: stream() not implemented");
  }

  /** @param {string} key @returns {Promise<void>} */
  async remove() {
    throw new Error("storage driver: remove() not implemented");
  }

  /** @param {string} key @returns {Promise<boolean>} */
  async exists() {
    return false;
  }
}

module.exports = BaseStorage;
