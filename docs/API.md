# PersonalOS — API

Base URL: `/api`. JSON only. Auth via `httpOnly` cookies. Non-GET requests
require `X-CSRF-Token` (value from `GET /api/auth/csrf`).

## Response envelope

Success:
```json
{ "success": true, "message": "Task created", "data": { }, "meta": { "page": 1, "limit": 20, "total": 57 } }
```
Error (from `middleware/errorHandler`):
```json
{ "success": false, "message": "Validation failed", "code": "VALIDATION_ERROR",
  "errors": [ { "path": "title", "message": "Required" } ] }
```

Common codes: `VALIDATION_ERROR` `UNAUTHENTICATED` `TOKEN_EXPIRED` `FORBIDDEN`
`NOT_FOUND` `CONFLICT` `RATE_LIMITED` `AGENT_PERMISSION_DENIED` `INTEGRATION_ERROR` `INTERNAL`.

List endpoints accept `?page&limit&sort&order&q&<filters>`. All mutation
endpoints emit an `ActivityLog` entry where meaningful.

## Resource map

| Group | Routes |
|---|---|
| `/api/auth` | `POST /register` (gated), `POST /login`, `POST /login/2fa`, `POST /refresh`, `POST /logout`, `POST /logout-all`, `GET /me`, `GET /csrf`, `PATCH /password`, `POST /recovery/request`, `POST /recovery/reset`, `POST /mfa/setup`, `POST /mfa/enable`, `POST /mfa/disable`, `GET /sessions`, `DELETE /sessions/:id` |
| `/api/profile` | `GET /`, `PUT /`, `GET /skills` `POST /skills` `PUT /skills/:id` `DELETE /skills/:id` (same for `experience`, `education`, `achievements`) |
| `/api/portfolio/public` | `GET /:handle` — public-only projection of profile + public skills/experience/education/achievements/projects |
| `/api/projects` | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `GET /:id/activity`, `GET /:id/analytics`, `GET /:id/board`, milestones: `GET|POST /:id/milestones`, `PATCH|DELETE /:id/milestones/:mid` |
| `/api/tasks` | `GET /` (filters: `project,status,due,tag`), `POST /`, `PATCH /:id`, `PATCH /:id/move` (kanban), `DELETE /:id`, `POST /:id/time` |
| `/api/habits` | `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id`, `POST /:id/check` `DELETE /:id/check` (per-date), `GET /:id/heatmap?from&to`, `GET /stats` (aggregate consistency) |
| `/api/notes` | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `GET /:id/backlinks`, `GET /graph`, `POST /ask` (RAG over knowledge — permission-gated) |
| `/api/files` | `GET /`, `POST /` (multipart, storage driver), `GET /:id`, `GET /:id/download`, `GET /:id/preview`, `PATCH /:id`, `POST /:id/archive`, `DELETE /:id`, folders: `GET|POST /folders` |
| `/api/bookmarks` | `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id`, `POST /:id/summarize` (explicit AI action) |
| `/api/contacts` | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| `/api/interactions` | `GET /` (`?contact,type,from,to`), `POST /`, `PATCH /:id`, `DELETE /:id`, `GET /timeline` |
| `/api/finance` | `GET /summary?from&to`, income `GET|POST /income` `PATCH|DELETE /income/:id`, expenses likewise, `GET|POST /budgets` `PATCH|DELETE /budgets/:id`, `GET /categories` `POST /categories`, `GET /recurring` `POST /recurring`, `GET /trends` |
| `/api/calendar` | `GET /events?from&to&view`, `POST /events`, `PATCH /events/:id`, `DELETE /events/:id` (`?scope=this|future|all`), `GET /agenda` |
| `/api/reminders` | `GET /`, `POST /`, `PATCH /:id`, `POST /:id/complete`, `POST /:id/snooze`, `POST /:id/cancel`, `DELETE /:id` |
| `/api/prompts` | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `POST /:id/duplicate`, `GET /:id/versions`, `POST /:id/versions`, `POST /:id/restore/:v`, `POST /improve` (prompt-improvement agent) |
| `/api/agents` | `GET /` (configured agents + status), `GET /:key`, `PATCH /:key` (enable, permissions, config), `POST /:key/run`, `GET /:key/executions`, `GET /executions/:id` |
| `/api/assistant` | `GET /briefing` (post-login greeting + today's focus), `GET /suggestions`, `POST /chat` (`{ message, history[] }` → `{ reply, actions[], history }`; runs a server-side tool-calling loop over tasks/notes/reminders/calendar/finance/projects/habits/bookmarks/contacts; `aiLimiter`) |
| `/api/analytics` | `GET /overview?grain`, `GET /:metric?grain&from&to`, `GET /heatmap/:kind`, `GET /github` |
| `/api/integrations` | `GET /`, `GET /:provider/connect` (→ OAuth URL), `GET /:provider/callback`, `POST /:provider/sync`, `DELETE /:provider` |
| `/api/email` | `GET /threads`, `GET /threads/:id`, `POST /threads/:id/important`, `POST /threads/:id/followup`, `POST /threads/:id/summarize`, `POST /threads/:id/extract-tasks` |
| `/api/linkedin` | `GET /profile` `PUT /profile`, `GET|POST /contacts`, `GET|POST /content-ideas`, `GET|POST /post-drafts`, `PATCH|DELETE` on each |
| `/api/vault` 🔒 | `GET /status`, `POST /setup` (first-time passphrase), `POST /unlock` (→ in-memory DEK, 15-min idle TTL), `POST /lock`, `POST /passphrase` (rotate — re-wraps DEK only), `GET /` (metadata only), `POST /`, `GET /:id/reveal` (decrypts one item), `PATCH /:id`, `DELETE /:id`, `POST /generate`, `POST /strength`. Vault-key routes are `vaultLimiter`-throttled. |
| `/api/search` | `GET /?q=&types=` — unified search across projects, tasks, notes, files, bookmarks, contacts, interactions, prompts, calendar |
| `/api/dashboard` | `GET /?widgets=` — aggregated widget payload; `PUT /layout` — persist widget order/visibility |
| `/api/activity` | `GET /?from&to&type` — chronological personal timeline |
| `/api/settings` | `GET /`, `PATCH /profile`, `PATCH /appearance`, `PATCH /notifications`, `PATCH /ai` (`{ provider, model, apiKey, financeAccess }` — key stored AES-256-GCM, never returned; `apiKey:""` clears, absent leaves it), `POST /ai/test` (fires one tiny real request). Security actions — password, 2FA, sessions — live under `/api/auth`. |
| `/api/data` | `GET /export` (full JSON archive download; vault excluded unless `?includeVault=encrypted`), `POST /import` (additive merge; `dataLimiter`) |
| `/api/health` | `GET /` — liveness + db state (no auth) |

## Middleware order (per request)

```
helmet → cors(allowlist) → cookieParser → express.json({limit}) → hpp
      → mongoSanitize (Express-5-safe) → rateLimiter(global)
      → router → validate(zod) → auth → authorize → controller
      → notFound → errorHandler
```

## Auth-exempt routes

`GET /api/health`, `GET /api/auth/csrf`, `POST /api/auth/login`, `POST /api/auth/login/2fa`,
`POST /api/auth/refresh`, `POST /api/auth/recovery/*`, `GET /api/portfolio/public/:handle`,
`GET /api/integrations/:provider/callback`.
