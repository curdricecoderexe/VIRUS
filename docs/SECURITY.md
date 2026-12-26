# PersonalOS — Security notes

Single-owner personal system. Threat model: protect the owner's data if the host
is compromised at rest, if a browser tab runs hostile JS, or if the API is
exposed to the internet. Not in scope: multi-tenant isolation, nation-state
adversaries, physical access to an unlocked machine.

Run `npm run security-review` before every deploy — it checks dependency
advisories, default/empty secrets, hardcoded credentials in `src/`, and
production-hostile config.

## Authentication & sessions

- Password hashing: bcrypt, cost 12 (`User.setPassword`).
- Access token: JWT, 15 min, `pos_at` httpOnly cookie. Refresh token: 30 d,
  `pos_rt` httpOnly cookie, rotated on every use with reuse detection
  (`auth.service.refresh` → revokes the whole family on a replayed token).
- `SameSite=Lax` + `Secure` (prod) + `HttpOnly` on both auth cookies.
- 2FA: TOTP (`otpauth`), secret stored AES-256-GCM encrypted, `select: false`.
- `changePassword` and vault passphrase change both revoke every other session.

## CSRF

Double-submit cookie (`middleware/csrf.js`). The SPA reads the non-httpOnly
`pos_csrf` cookie and echoes it in `X-CSRF-Token` on every mutating request.
Enforced only when the request carries an auth cookie (pure Bearer / server-to
-server is exempt). Bootstrap/refresh/login/recovery paths are on an explicit
allowlist. Verified: vault, settings and data-import mutations all require a
valid token (a POST without the header returns 403 `CSRF_FAILED`).

## XSS

- React escapes by default. The only `dangerouslySetInnerHTML` is in
  `features/notes/Markdown.jsx`, which renders a hand-rolled markdown subset from
  **escaped** input (`escapeHtml` runs before any tag is emitted; `[[wiki-links]]`
  become click handlers, not `href`s).
- No `eval`, `new Function`, or string-src `<script>` in the app.
- Helmet sets a default CSP in production (`app.js`); dev disables it so Vite's
  HMR works. Tighten the prod CSP per deployment if you add external origins.
- User-supplied URLs (bookmarks, avatar, social links) are rendered as text or
  `href` only after zod `.url()` validation; `javascript:` fails that check.

## Injection

- `utils/sanitize.js` strips `$`- and `.`-prefixed keys from body/params/query
  (Express-5-safe replacement for `express-mongo-sanitize`).
- All list filters go through `utils/query.js` allowlists — raw `req.query` is
  never spread into a Mongo filter.
- `hpp` collapses duplicated query params.
- Every zod validator bounds string length and array size.

## The password vault

Envelope encryption (`utils/vaultCrypto.js`, `docs` below):

```
passphrase ──scrypt(N=2^15, + VAULT_PEPPER, per-vault salt)──▶ KEK
KEK ──AES-256-GCM──▶ wraps a random 256-bit DEK        (stored: VaultKey.wrappedDek)
DEK ──AES-256-GCM──▶ encrypts every item password + note (stored: VaultItem.secret / .notesEnc)
```

- The passphrase and KEK are never stored or logged. The DEK exists decrypted
  only in `services/vaultSession.js` — an in-memory map, 15-min sliding idle TTL,
  cleared on lock and on process exit.
- Rotating the passphrase re-wraps the DEK only; item ciphertext is untouched
  (verified: `POST /vault/passphrase` then `GET /vault/:id/reveal` still works).
- `VaultItem.secret` / `.notesEnc` and the whole `VaultKey` doc are
  `select: false` and stripped from every `toJSON`.
- The vault is excluded from: pino logs (redaction paths), global search
  (`SEARCHABLE_TYPES` is a fixed list without it), every AI agent
  (`FORBIDDEN_MODULES` in `agents/permissions.js` — no grant can reach it), and
  the data export unless `?includeVault=encrypted` is passed (then ciphertext
  only).
- Wrong passphrase → 401 `VAULT_BAD_PASSPHRASE` (GCM auth-tag failure, constant
  work). Locked vault write/reveal → 423 `VAULT_LOCKED`.
- `vaultLimiter`: 15 attempts / 15 min on setup/unlock/passphrase.

## Logging

`utils/logger.js` redaction covers: `authorization` / `cookie` / `x-csrf-token`
headers, `set-cookie`, every `*.password` / `*.passphrase` / `*.token` /
`*.secret` / `*.apiKey`, the vault blobs (`*.wrappedDek`, `*.dek`, `*.ciphertext`,
`*.iv`, `*.tag`, `*.notesEnc`), MFA material, and `req.body.{currentPassword,
newPassword, code}`. Error logs carry a `reqId`, method, url and `userId` — never
the body.

## Rate limiting

| Limiter        | Window | Max | Applies to |
|----------------|--------|-----|------------|
| `globalLimiter`| 15 min | 300 | all `/api` |
| `authLimiter`  | 15 min | 20  | login, 2FA, recovery, password change |
| `vaultLimiter` | 15 min | 15  | vault setup / unlock / passphrase |
| `aiLimiter`    | 1 min  | 10  | agent runs, `/ask`, `/improve`, `/summarize` |
| `dataLimiter`  | 1 hour | 20  | data export / import |

`app.set("trust proxy", 1)` — set the real hop count for your deployment so the
limiter keys on the client IP, not the proxy.

## Secrets & transport

- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `VAULT_PEPPER`, `INTEGRATION_KEY`:
  generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
  Losing `VAULT_PEPPER` makes every vault entry unrecoverable — back it up
  separately from the database.
- Integration OAuth tokens: `JSON.stringify` → AES-256-GCM → `Integration.secret`
  (`select: false`).
- User LLM API key (Settings → AI): AES-256-GCM (`utils/crypto`, `INTEGRATION_KEY`)
  → `User.aiApiKeyEnc` (`select: false`, stripped from `toJSON`, redacted in logs).
  Never returned to the client — the settings payload carries only a `…last4`
  hint. A per-user key overrides the `AI_*` env fallback.
- Set `COOKIE_SECURE=true` and terminate TLS in front of the API in production.
- `.env` / `.env.*` are git-ignored (`!.env.example` kept).

## Known limitations

- `vaultSession` is single-process — a horizontally-scaled API would need a
  shared store (Redis) with the DEK encrypted at rest under a per-node key.
- Download links (`<a href>` to `/api/files/:id/download`) rely on the httpOnly
  cookie and can't trigger the axios refresh-retry, so a download started >15 min
  after the last API call 401s until the next in-app request refreshes.
- Data import is additive-only and does not verify an archive signature — only
  import archives you produced.
