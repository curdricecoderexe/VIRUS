# PersonalOS — Deployment

Two parts: the **API** (Node/Express, needs MongoDB) and the **web** app (static
Vite build). They can run on one box with `docker compose`, or be split — API on
a container host, web on a CDN.

---

## 1. Prerequisites

- Node 22+ (only to build the web bundle if you don't use the Docker image).
- A MongoDB 8.x database — self-hosted or **MongoDB Atlas** (recommended).
- A domain with TLS (Let's Encrypt / your platform's managed certs).
- Real secret values (see §3).

---

## 2. Quick path — Docker Compose (single host)

```bash
git clone <repo> && cd personalos
cp BE/.env.example BE/.env          # then edit — fill in real secrets
docker compose up -d --build
docker compose exec api npm run create:owner   # seeds the owner account
docker compose exec api npm run security-review
```

- Web is published on `:8080` (map it behind your TLS terminator / reverse proxy).
- `nginx` in the `web` container proxies `/api/*` to the `api` service, so the
  browser only ever talks to one origin — no CORS in production.
- Mongo data persists in the `mongo-data` volume; uploads in `uploads`.

To use Atlas instead of the bundled Mongo: delete the `mongo` service from
`docker-compose.yml`, remove the `depends_on`, and set `MONGO_URI` in `BE/.env`
to the `mongodb+srv://…` string.

---

## 3. Environment

Generate every secret fresh — never reuse the `.env.example` placeholders:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # JWT_* secrets
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # VAULT_PEPPER, INTEGRATION_KEY
```

Production `BE/.env` must set:

| Var | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `MONGO_URI` | your database URI |
| `CLIENT_ORIGIN` | the real web origin(s), comma-separated — e.g. `https://os.example.com` |
| `COOKIE_SECURE` | `true` (cookies only sent over HTTPS) |
| `COOKIE_DOMAIN` | your apex/subdomain if the API and web share a parent domain |
| `TRUST_PROXY` | number of proxies in front of the API (nginx = `1`) |
| `ALLOW_REGISTRATION` | `false` once the owner account exists |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | fresh 48-byte hex |
| `VAULT_PEPPER`, `INTEGRATION_KEY` | fresh 32-byte hex |
| `AI_API_KEY` | Anthropic key (optional — mock provider runs without it) |
| `GOOGLE_*` / `GITHUB_*` | only if you use those integrations; fix the OAuth redirect URIs |

**Back up `VAULT_PEPPER` somewhere other than the database.** Losing it makes
every password-vault entry permanently unreadable, even with a full DB restore.

`npm run security-review` fails the build on empty/placeholder secrets and on
`NODE_ENV=production` with `COOKIE_SECURE!=true`.

---

## 4. Split deployment

### API → container host (Fly.io, Railway, Render, ECS, a VPS…)

- Build: `docker build -t personalos-api ./BE`
- Run with the env from §3. Expose port `4000`. Put TLS + a reverse proxy in
  front; set `TRUST_PROXY` to the proxy hop count.
- Health check: `GET /api/health` → `200` with `{ status: "ok", db: "connected" }`.
- Persistent disk mounted at `/app/uploads` **only if** `STORAGE_DRIVER=local`.
  For a stateless API, implement/enable the `s3` driver (`BE/src/storage/`).
- Graceful shutdown is handled (`SIGTERM`/`SIGINT` → drain HTTP → close Mongo).

### Web → static host / CDN (Netlify, Cloudflare Pages, S3+CloudFront, Vercel…)

```bash
cd FE
VITE_API_URL=https://api.example.com/api npm run build
# deploy ./dist
```

- `VITE_API_URL` is **baked in at build time**. Rebuild to change it.
- Add a SPA rewrite: all paths → `/index.html` (except real files).
- If the API is on a different origin, it must allow that origin in
  `CLIENT_ORIGIN`, and `COOKIE_DOMAIN` must be a shared parent domain (or use a
  same-origin `/api` proxy at the edge to avoid third-party-cookie problems).

---

## 5. MongoDB Atlas

1. Create an M10+ cluster (M0 free tier works for a single user but has no
   backups).
2. **Network Access** → allow your API host's egress IP (or VPC peering).
3. **Database Access** → a user scoped to the `personalos` database.
4. Connection string → `MONGO_URI`.
5. **Backup**: enable Continuous Cloud Backups (point-in-time restore). For a
   self-hosted Mongo, schedule `mongodump` to off-box storage:
   ```bash
   mongodump --uri "$MONGO_URI" --archive | gzip > personalos-$(date +%F).archive.gz
   ```
6. Indexes: the API sets `autoIndex: false` in production. After the first
   deploy, build indexes once:
   ```bash
   docker compose exec api node -e "require('./src/config/db').connectDB().then(async()=>{for(const m of Object.values(require('mongoose').models)) await m.syncIndexes(); process.exit(0)})"
   ```

---

## 6. Monitoring

- **Liveness/readiness**: `GET /api/health` (no auth). `db` must read `connected`.
- **Logs**: pino JSON on stdout in production — ship to your platform's log
  aggregator. Secrets are redacted (`utils/logger.js`); every error line carries
  `reqId`, `method`, `url`, `userId`.
- **Uptime**: hit `/api/health` from an external monitor every 60 s.
- **Rate-limit 429s** in the logs indicate either abuse or a misconfigured
  `TRUST_PROXY` (all requests keyed to the proxy IP).

---

## 7. Post-deploy checklist

- [ ] `npm run security-review` clean
- [ ] `create:owner` run; can sign in; `ALLOW_REGISTRATION=false`
- [ ] HTTPS enforced; `COOKIE_SECURE=true`; auth cookies show `Secure; HttpOnly; SameSite=Lax`
- [ ] `/api/health` reachable by the monitor, blocked bodies elsewhere require auth
- [ ] DB backups enabled and a test restore done
- [ ] `VAULT_PEPPER` + `JWT_*` secrets backed up outside the DB
- [ ] Vault: set up, add an item, lock, unlock, reveal — round-trips
- [ ] Data export downloads; re-import skips duplicates
- [ ] CDN cache: `/assets/*` immutable, `/index.html` not cached
