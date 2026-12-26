"use strict";

/**
 * Static security review.  `npm --prefix BE run security-review`
 *
 * No network, no DB. Checks:
 *   1. dependency vulnerabilities  (npm audit)
 *   2. dev/default secrets still in use in .env
 *   3. obvious hardcoded secrets committed to src/
 *   4. production-hostile config (COOKIE_SECURE=false + NODE_ENV=production, …)
 *   5. that .env is git-ignored
 *
 * Exit code: 0 = clean or warnings only, 1 = at least one HIGH/CRITICAL finding.
 */

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const SRC = path.join(ROOT, "src");

const findings = [];
const add = (level, title, detail) => findings.push({ level, title, detail });

// ── 1. npm audit ─────────────────────────────────────────
function auditDeps() {
  try {
    const raw = execSync("npm audit --json --omit=dev", { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] });
    const json = JSON.parse(raw.toString());
    const v = json.metadata?.vulnerabilities || {};
    const high = (v.high || 0) + (v.critical || 0);
    if (high > 0) add("HIGH", `${high} high/critical dependency vulnerabilities`, "Run `npm audit` for details, then `npm audit fix`.");
    else if ((v.moderate || 0) + (v.low || 0) > 0) add("LOW", `${(v.moderate || 0) + (v.low || 0)} low/moderate dependency advisories`, "Review with `npm audit`.");
    else add("OK", "npm audit: no known vulnerabilities in prod deps", "");
  } catch (err) {
    // npm audit exits non-zero when vulns exist; parse stdout if present
    const out = err.stdout?.toString() || "";
    try {
      const json = JSON.parse(out);
      const v = json.metadata?.vulnerabilities || {};
      const high = (v.high || 0) + (v.critical || 0);
      if (high > 0) add("HIGH", `${high} high/critical dependency vulnerabilities`, "Run `npm audit`, then `npm audit fix`.");
      else add("LOW", "Some dependency advisories present", "Review with `npm audit`.");
    } catch {
      add("WARN", "Could not run npm audit", String(err.message).slice(0, 160));
    }
  }
}

// ── 2. default secrets in .env ───────────────────────────
const DEFAULT_MARKERS = [
  "change-me", "changeme", "dev-only", "dev-only-vault-pepper-change-me",
  "dev-only-integration-key-change", "change-me-access", "change-me-refresh",
  "personalos-dev", "secret", "password123",
];
function checkEnv() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) {
    add("WARN", "BE/.env not found", "Nothing to check — copy .env.example and fill it in.");
    return;
  }
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  const kv = {};
  for (const line of lines) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (m) kv[m[1]] = m[2].trim();
  }
  const SECRET_KEYS = ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET", "VAULT_PEPPER", "INTEGRATION_KEY"];
  for (const k of SECRET_KEYS) {
    const val = (kv[k] || "").toLowerCase();
    if (!val) { add("HIGH", `${k} is empty`, "Generate: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\""); continue; }
    if (DEFAULT_MARKERS.some((mk) => val.includes(mk))) add("HIGH", `${k} still uses a placeholder value`, "Replace with a real random secret before any deploy.");
    else if (val.length < 24) add("MEDIUM", `${k} is short (${val.length} chars)`, "Use >= 32 random chars.");
  }
  if (kv.NODE_ENV === "production") {
    if (kv.COOKIE_SECURE !== "true") add("HIGH", "NODE_ENV=production but COOKIE_SECURE!=true", "Auth cookies will be sent over plain HTTP.");
    if (kv.ALLOW_REGISTRATION === "true") add("MEDIUM", "ALLOW_REGISTRATION=true in production", "Disable once the owner account exists.");
    if ((kv.CLIENT_ORIGIN || "").includes("localhost")) add("MEDIUM", "CLIENT_ORIGIN points at localhost in production", "Set it to the real frontend origin(s).");
  }
}

// ── 3. hardcoded secrets in source ───────────────────────
const SECRET_RX = [
  { rx: /sk-ant-[a-z0-9-]{20,}/i, what: "Anthropic API key" },
  { rx: /AKIA[0-9A-Z]{16}/, what: "AWS access key id" },
  { rx: /ghp_[A-Za-z0-9]{36}/, what: "GitHub personal access token" },
  { rx: /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/, what: "private key" },
  { rx: /mongodb\+srv:\/\/[^:]+:[^@]+@/, what: "MongoDB connection string with password" },
];
function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (/\.(js|json)$/.test(entry.name)) acc.push(full);
  }
  return acc;
}
function scanSource() {
  let hits = 0;
  for (const file of walk(SRC)) {
    const text = fs.readFileSync(file, "utf8");
    for (const { rx, what } of SECRET_RX) {
      if (rx.test(text)) {
        hits += 1;
        add("CRITICAL", `Possible ${what} in ${path.relative(ROOT, file)}`, "Rotate it immediately and move it to an env var.");
      }
    }
  }
  if (!hits) add("OK", "No hardcoded secrets found in src/", "");
}

// ── 4. .env ignored ──────────────────────────────────────
function checkGitignore() {
  const gi = path.join(ROOT, "..", ".gitignore");
  if (!fs.existsSync(gi)) { add("MEDIUM", "No root .gitignore found", "Add one that ignores .env"); return; }
  const text = fs.readFileSync(gi, "utf8");
  if (/^\.env(\s|$|\*)/m.test(text) || text.includes(".env\n") || text.includes(".env*")) add("OK", ".env is git-ignored", "");
  else add("HIGH", ".env may not be git-ignored", "Add `.env` and `.env.*` (with `!.env.example`) to .gitignore.");
}

// ── run ──────────────────────────────────────────────────
auditDeps();
checkEnv();
scanSource();
checkGitignore();

const order = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, WARN: 4, OK: 5 };
findings.sort((a, b) => order[a.level] - order[b.level]);

const icon = { CRITICAL: "🔴", HIGH: "🔴", MEDIUM: "🟡", LOW: "⚪", WARN: "🟠", OK: "🟢" };
process.stdout.write("\nPersonalOS security review\n──────────────────────────\n");
for (const f of findings) {
  process.stdout.write(`${icon[f.level] || "•"} [${f.level}] ${f.title}\n`);
  if (f.detail) process.stdout.write(`   ↳ ${f.detail}\n`);
}

const blocking = findings.filter((f) => f.level === "CRITICAL" || f.level === "HIGH");
process.stdout.write(
  `\n${findings.filter((f) => f.level !== "OK").length} issue(s), ${blocking.length} blocking.\n`
);
process.exit(blocking.length ? 1 : 0);
