# PersonalOS — Architecture

> A private personal operating system for portfolio, projects, productivity,
> consistency, files, notes, finances, calendar, bookmarks, reminders,
> interactions, prompts and AI-assisted planning.
>
> Single-owner by default, multi-user-ready by design.

---

## 1. Tech stack

| Layer      | Choice |
|------------|--------|
| Frontend   | React 19 + Vite 8, JavaScript (ESM), React Router 7, Tailwind CSS v4, TanStack Query, Zustand, Recharts, lucide-react |
| Backend    | Node.js + Express 5, MongoDB + Mongoose 9 (CommonJS) |
| Auth       | JWT access token (short-lived) + refresh token, both in `httpOnly` `SameSite` cookies; bcrypt password hashing; 2FA-ready (TOTP) |
| Validation | Zod schemas per route (`middleware/validate.js`) |
| Storage    | Pluggable storage driver abstraction (`services/storage/*`) — local disk now, S3/GCS later |
| AI         | Provider-agnostic agent runtime under `server/agents` with an explicit per-agent permission model |
| Integrations | OAuth-based connector layer under `server/integrations` (Gmail, Google Calendar, GitHub) |

### Decisions made (unspecified details)

- **Language: JavaScript, not TypeScript** — matches the existing scaffold, keeps the surface small. JSDoc used for shared contracts.
- **Directory names: `FE/` and `BE/`** — kept from the existing repo. They map to the spec's `client/` and `server/`. All docs use `client`/`server` conceptually; on disk they are `FE`/`BE`.
- **Refresh-token rotation** with a server-side `Session` record (jti allowlist) so logout / "sign out everywhere" actually works.
- **Password vault** uses envelope encryption (AES-256-GCM) with a key derived from a separate *vault passphrase* via scrypt — never the login password, never persisted. Vault plaintext never touches logs or AI.
- **MongoDB** is expected via `MONGO_URI` (local `mongod` or Atlas). No local mongod is installed in this environment; Atlas free tier is the assumed target.

---

## 2. System architecture

```mermaid
flowchart TB
    subgraph Client["FE — React SPA (Vite)"]
        UI[Pages + Feature modules]
        CP[Command palette / global search]
        Q[TanStack Query cache]
        St[Zustand: theme, layout, session hint]
        Svc[services/* — axios API layer]
        UI --> Q --> Svc
        CP --> Svc
        UI --> St
    end

    subgraph Server["BE — Express REST API"]
        MW[Middleware: helmet, cors, cookies, rate-limit,\nsanitize, auth, authorize, validate]
        RT[routes/* → controllers/*]
        SV[services/* — business logic]
        AG[agents/* — AI runtime]
        IN[integrations/* — OAuth connectors]
        STG[services/storage — storage driver]
        MW --> RT --> SV
        SV --> AG
        SV --> IN
        SV --> STG
    end

    subgraph Data["Data + external"]
        DB[(MongoDB / Mongoose)]
        FS[(Local disk / S3 later)]
        LLM[(LLM provider API)]
        EXT[(Gmail / Google Calendar / GitHub APIs)]
    end

    Svc -- "HTTPS + httpOnly cookies" --> MW
    SV --> DB
    STG --> FS
    AG --> LLM
    IN --> EXT
```

### Layered backend contract

```
route  → validate(zod) → auth → authorize → controller → service → model
                                                  │
                                          ApiResponse / ApiError
```

- **Controllers** are thin: parse the request, call one service, shape the response. No DB calls, no business rules.
- **Services** own business logic, transactions, cross-entity rules, and activity logging. Reusable from controllers, agents, and jobs.
- **Models** own schema, indexes, virtuals, and document-level guards.
- Every controller is wrapped in `asyncHandler`; all errors converge on `middleware/errorHandler.js`.

---

## 3. Folder structure

```
BUNNYHUB/
├── package.json            # root dev scripts (concurrently)
├── docs/                   # this folder
├── BE/                     # "server"
│   ├── index.js            # thin entry → src/server.js
│   └── src/
│       ├── config/         # env loading + validation, db connection
│       ├── constants/      # enums (statuses, types, permissions)
│       ├── controllers/    # thin request handlers, one file per resource
│       ├── middleware/     # auth, authorize, validate, errorHandler, rateLimiter, sanitize
│       ├── models/         # Mongoose schemas (see DATABASE.md)
│       ├── routes/         # express routers, mounted under /api/*
│       ├── services/       # business logic; storage/ subfolder = storage drivers
│       ├── agents/         # AI agent runtime: BaseAgent, registry, permissions, per-agent files
│       ├── integrations/   # OAuth connectors: BaseIntegration, registry, gmail/, gcal/, github/
│       ├── validators/     # zod schemas per resource
│       ├── utils/          # ApiError, ApiResponse, asyncHandler, logger, crypto, sanitize
│       ├── app.js          # express app assembly (no listen)
│       └── server.js       # bootstrap: connect db, start http
└── FE/                     # "client"
    └── src/
        ├── components/     # shared presentational components; ui/ = design-system primitives
        ├── layouts/        # AppLayout (sidebar+topbar), AuthLayout
        ├── pages/          # route-level screens, one per sidebar section
        ├── features/       # per-domain logic: hooks, api calls, feature components
        ├── charts/         # Recharts wrappers (design-system themed)
        ├── hooks/          # cross-cutting hooks (useAuth, useTheme, useHotkey, useDebounce)
        ├── services/       # axios instance + per-resource API modules
        ├── context/        # ThemeContext, AuthContext, CommandPaletteContext
        ├── routes/         # ProtectedRoute, router config
        ├── lib/            # cn(), query client, formatters
        └── utils/          # pure helpers
```

Rule: **business logic stays out of React components.** Components call `features/*` hooks → `services/*` → API.

---

## 4. Authentication flow

```mermaid
sequenceDiagram
    participant U as Browser (React)
    participant API as Express API
    participant DB as MongoDB

    Note over U,API: Login
    U->>API: POST /api/auth/login { email, password }
    API->>DB: find User, bcrypt.compare
    alt 2FA enabled
        API-->>U: 200 { mfaRequired: true, mfaToken }
        U->>API: POST /api/auth/login/2fa { mfaToken, code }
    end
    API->>DB: create Session (jti, ua, ip)
    API-->>U: Set-Cookie access (15m) + refresh (30d), httpOnly SameSite=Lax
    API-->>U: 200 { user }

    Note over U,API: Authenticated request
    U->>API: GET /api/* (cookie sent automatically)
    API->>API: middleware/auth → verify access JWT
    API-->>U: 200 { success, data }

    Note over U,API: Access token expired
    U->>API: GET /api/* → 401 TOKEN_EXPIRED
    U->>API: POST /api/auth/refresh (refresh cookie)
    API->>DB: verify refresh jti in Session, rotate jti
    API-->>U: new access + refresh cookies
    U->>API: retry original request

    Note over U,API: Logout
    U->>API: POST /api/auth/logout
    API->>DB: delete Session(s)
    API-->>U: clear cookies
```

- **Access token**: JWT, ~15 min, `httpOnly` cookie `pos_at`.
- **Refresh token**: JWT with `jti`, ~30 days, `httpOnly` cookie `pos_rt`, path-scoped to `/api/auth`. Rotated on every use; reuse of a retired `jti` revokes the whole session family.
- **CSRF**: `SameSite=Lax` cookies + a double-submit `X-CSRF-Token` header required on all non-GET requests. Origin allowlist enforced in CORS.
- **Single-owner mode**: `ALLOW_REGISTRATION=false` after the first account. `npm --prefix BE run create:owner` seeds the owner account from env.
- **Account recovery**: signed, single-use, time-boxed reset token emailed via the notification layer (architecture in place; email delivery is an integration).
- **2FA-ready**: `User.mfa = { enabled, secret (encrypted), backupCodes[] }`. TOTP verify step slots into the login sequence above without changing the token model.

### Authorization

```
middleware/authorize.js
  ├── requireRole('owner' | 'admin' | 'user')
  └── requireOwnership(model, paramIdField)   // doc.user === req.user.id
```

Every domain document carries `user: ObjectId` and is filtered by it in services — the multi-user seam is present from day one even while only one user exists.

---

## 5. AI agent architecture

```mermaid
flowchart TB
    Req[POST /api/agents/:key/run] --> Ctl[agent.controller]
    Ctl --> Reg[agents/registry]
    Reg --> Agent[Concrete agent e.g. CareerAgent]

    subgraph AgentRuntime["BaseAgent.execute()"]
        Perm{Permission check\nAgent.permissions ⊆ granted?}
        Ctx[Context builder\nreads ONLY permitted resources]
        Tools[Tool dispatch\nread/write tools gated per permission]
        LLM[LLM call\nprovider-agnostic client]
        Log[(AgentExecution log\ninput, output, tokens, tools used)]
    end

    Agent --> Perm --> Ctx --> LLM --> Tools --> Log
    Perm -- denied --> Err[403 AGENT_PERMISSION_DENIED]

    Ctx -.->|never| Vault[(Password vault ❌)]
    Ctx -.->|opt-in only| Fin[(Finance data)]
```

- **Registry**: `agents/registry.js` maps a stable `key` → agent instance. Adding an agent = one file + one registry line.
- **BaseAgent** provides: `systemInstructions`, `permissions` (required scopes), `tools`, `buildContext()`, `execute()`, and structured logging to `AgentExecution`.
- **Permission model** (`constants/permissions.js`):
  `READ_NOTES READ_PROJECTS READ_HABITS READ_FINANCE READ_CALENDAR READ_EMAIL READ_PORTFOLIO READ_GOALS WRITE_TASKS WRITE_NOTES WRITE_REMINDERS`
- **Hard rules enforced in `BaseAgent`, not per-agent:**
  - Password-vault models are **not importable** from `agents/` (lint boundary + runtime guard). No permission grants vault access.
  - `READ_FINANCE` is **opt-in per agent** and defaults off; toggled in Settings → AI.
  - Every execution writes an `AgentExecution` row; prompts/outputs are redacted of anything tagged sensitive.
  - Agents call **services**, never models directly, so ownership filters and validation always apply.
- **Example agents**: `CareerAgent`, `StudyAgent`, `ProjectAgent`, `ProductivityAgent`, `FinanceAgent`, `KnowledgeAgent`, `DailyReviewAgent`, `GoalAgent`.

---

## 6. Integration architecture

```mermaid
flowchart LR
    subgraph Connector["integrations/<provider>"]
        OAuth[oauth.js — auth URL, token exchange, refresh]
        Client[client.js — typed API wrapper]
        Sync[sync.js — pull into local models]
    end
    Settings[Settings → Integrations] -->|Connect| OAuth
    OAuth --> Store[(Integration model\nencrypted tokens)]
    Store --> Client --> Provider[(Gmail / GCal / GitHub)]
    Sync --> Models[(Email / CalendarEvent / GitHub activity)]
    Cron[scheduled sync] --> Sync
```

- `BaseIntegration` defines: `key`, `scopes`, `getAuthUrl()`, `handleCallback()`, `refreshTokens()`, `sync()`, `disconnect()`.
- Tokens live in the `Integration` model, **encrypted at rest** (AES-256-GCM, `INTEGRATION_KEY`).
- No scraping. Gmail/LinkedIn/GitHub via official OAuth/API only. LinkedIn ships as a manual tracker with an integration seam but no live connector.

---

## 7. Data-flow architecture

```mermaid
flowchart TB
    subgraph Write["Write path"]
        A[UI action] --> B[feature hook → services/*.post]
        B --> C[validate zod] --> D[controller] --> E[service]
        E --> F[(model.save)]
        E --> G[ActivityLog.record]
        E --> H[analytics counters / streak recompute]
    end

    subgraph Read["Dashboard read path"]
        DUI[Dashboard] --> DQ["GET /api/dashboard?widgets=..."]
        DQ --> DS[dashboard.service:\nparallel fan-out to domain services]
        DS --> R1[tasks today]
        DS --> R2[streak]
        DS --> R3[calendar upcoming]
        DS --> R4[finance summary]
        DS --> R5[recent notes/files/calls/bookmarks]
        DS --> R6[AI recommendations cache]
        DS --> Agg[single aggregated payload]
    end

    subgraph Analytics["Analytics path"]
        Src[Habits/Projects/Tasks/Calendar/Finance/GitHub/Notes] --> Roll[analytics.service\ntime-bucketed aggregation pipelines]
        Roll --> Cache[(rollup cache w/ TTL)]
        Cache --> Charts[charts/*]
    end
```

- **ActivityLog** is written by services on every meaningful mutation → powers the activity timeline and feeds analytics.
- **Global search**: `GET /api/search?q=` fans out to per-resource text indexes and merges ranked results; the command palette (`Ctrl/Cmd + K`) consumes the same endpoint plus a static action list.
- **Consistent response envelope** everywhere:
  ```json
  { "success": true, "message": "...", "data": {}, "meta": { "page": 1 } }
  ```
  Errors: `{ "success": false, "message": "...", "code": "ERR_CODE", "errors": [] }`

---

## 8. Security posture

Password hashing (bcrypt) · JWT in httpOnly cookies · refresh rotation + reuse detection · CORS origin allowlist · Helmet secure headers · per-route + global rate limiting · Zod input validation · Mongo-injection sanitisation (Express-5-safe custom sanitizer) · HPP · payload size caps · vault envelope encryption (AES-256-GCM) · integration tokens encrypted at rest · secrets only in `.env` (git-ignored) · pino redaction so tokens/passwords/vault never hit logs · agents structurally barred from the vault.

See `docs/API.md` for the endpoint map and `docs/DATABASE.md` for models, and `docs/ROADMAP.md` for the phased build plan.
