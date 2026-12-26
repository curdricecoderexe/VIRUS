# PersonalOS

A private personal operating system — portfolio, projects, productivity, consistency,
files, notes, finances, calendar, bookmarks, reminders, interactions, prompts and
AI-assisted planning. Single-owner by default, multi-user-ready by design.

MERN: **M**ongoDB · **E**xpress 5 · **R**eact 19 (Vite) · **N**ode.

## Layout

```
BUNNYHUB/
├── BE/      backend  — Express REST API  (spec's "server")
├── FE/      frontend — React SPA         (spec's "client")
└── docs/    architecture, database, API and roadmap
```

## Prerequisites

- Node ≥ 20
- MongoDB on `:27017` — the Windows **MongoDB** service (`net start MongoDB`
  from an elevated prompt), a standalone `mongod`, or a MongoDB Atlas URI in
  `BE/.env`.

  A standalone instance with a user-writable data dir (no admin needed):

  ```bash
  mkdir -p "$LOCALAPPDATA/personalos-mongo/data"
  "/c/Program Files/MongoDB/Server/8.2/bin/mongod.exe" \
    --dbpath "$LOCALAPPDATA/personalos-mongo/data" --port 27017 --bind_ip 127.0.0.1
  ```

  After first start, seed the owner + demo data:
  `npm --prefix BE run create:owner && npm --prefix BE run seed:dev`

## Setup

```bash
npm run install:all          # root + BE + FE dependencies

cp BE/.env.example BE/.env    # then fill in MONGO_URI and secrets
cp FE/.env.example FE/.env
```

Generate backend secrets:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # JWT secrets
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # VAULT_PEPPER, INTEGRATION_KEY
```

## Run

```bash
npm run dev        # API (:4000) + web (:5173) together
npm run dev:api    # API only
npm run dev:web    # web only
```

Health check: <http://localhost:4000/api/health>

> Backend authentication lands in **phase 2**. Until then, set
> `VITE_AUTH_BYPASS=true` in `FE/.env` to preview the app shell.

## Documentation

| File | Contents |
|------|----------|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System, auth flow, AI agent architecture, integration + data-flow diagrams |
| [docs/DATABASE.md](docs/DATABASE.md) | ER diagram and all 28 Mongoose models |
| [docs/API.md](docs/API.md) | REST endpoint map, response envelope, middleware order |
| [docs/ROADMAP.md](docs/ROADMAP.md) | The 22-phase incremental build plan and current status |

## Status

**Phase 1 complete** — architecture, folder structure, backend foundation
(config, DB, security middleware, centralised errors, health), frontend
foundation (Tailwind v4, router, theme, app shell, sidebar, command palette,
protected routing). Next: **phase 2 — authentication**.
