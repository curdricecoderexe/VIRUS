# PersonalOS — Build roadmap

Incremental. After every phase: run both apps, hit the endpoints, check the UI,
fix errors before moving on. No phase starts on top of broken code.

Per-feature checklist (applied to phases 6+):
`design → model → service → controller → routes → validation → FE service → UI → smoke test → integrate`

| # | Phase | Status | Notes |
|---|-------|--------|-------|
| 1 | Project architecture | ✅ done | Docs, folder structure, backend foundation (config, db, app, error handling, security middleware, health), frontend foundation (Tailwind v4, router, theme, app shell, sidebar, protected-route wiring), dev tooling. |
| 2 | Authentication | ✅ done | `Session` model + refresh rotation w/ reuse detection; `token`/`mfa`/`auth` services; JWT access+refresh httpOnly cookies; double-submit CSRF; `/api/auth` routes (login, 2FA challenge, refresh, logout, logout-all, me, password change, recovery request/reset, sessions list/revoke, MFA setup/enable/disable); TOTP 2FA (otpauth + QR) fully working; owner-seed script; FE login + 2FA step + forgot/reset pages; AuthContext + ProtectedRoute + RedirectIfAuthed live. All flows verified via curl + browser. |
| 3 | Dashboard shell | ✅ done | `dashboard.service.js` aggregator (12 widget providers, `Promise.allSettled` fan-out, each returns a stable shape + `pending` flag until its feature phase lands); `GET /api/dashboard?widgets=` + `PUT /api/dashboard/layout` persisting to `User.preferences.dashboardLayout`. FE: `useDashboard` hook (TanStack Query + optimistic debounced layout save), `DashboardGrid` with dnd-kit sortable, `WidgetShell` + `widgetRegistry`, Customize mode (drag-reorder · hide/show · 1↔2 col width). Verified: layout round-trips + survives reload; no console errors. |
| 4 | Navigation & command center | ✅ done | `search.service.js` — pluggable per-resource searcher registry (`register(type, fn)`), `Promise.allSettled` fan-out, relevance ranking, min-2-char guard; `GET /api/search?q=&types=&limit=`. FE: `lib/commands.js` (command catalogue — nav + phase-gated quick-creates + actions), `context/CommandContext.jsx` (⌘K + `useCommand()`), rewritten `CommandPalette` (grouped: Recent · Go to · Create · Actions · live search results, full keyboard nav), `features/search/useGlobalSearch.js` (debounced), `hooks/useRecentPages.js` (localStorage). Verified in browser: grouping, keyword filter, action execution (theme toggle), nav; search endpoint unit-tested. |
| 5 | Database foundation | ✅ done | Models: `ActivityLog`, `Category` (+ per-kind starter defaults, auto-seeded on first access), `Notification`, `AnalyticsRollup`. `activity.service` now persists to `ActivityLog` + `list()`/`recent()`; `notification.service` persists + `list`/`unreadCount`/`markRead`/`markAllRead` + provider registry. Shared utils: `utils/query.js` (`paginatedList`), `utils/crud.js` (`crudService`/`crudController` factories the feature phases spread). Routes: `/api/activity`, `/api/notifications`, `/api/categories`. `common.validators.js` (listQuery/idParam). `seed:dev` script. FE: `/activity` page + `ActivityFeed` (day-grouped, infinite scroll), `NotificationBell` in topbar (unread badge, panel, mark-read). Verified end-to-end in browser. |
| 6 | Portfolio | ✅ done | Models: `Profile` (per-section `visibility` + `published` master switch), `Skill`/`Experience`/`Education`/`Achievement`, `Project` (full schema — phase 7 extends). Services via `crudService` factories. `/api/portfolio/*` (profile PUT, skills/experience/education/achievements CRUD) + `GET /api/portfolio/public/:handle` (no auth, public-only projection). `/api/projects` CRUD. FE: `/portfolio` tabbed manager (`DynamicForm` schema-driven modals, `CollectionSection` generic list), `ProfileSection` (handle + publish + per-section toggles), **public page at `/p/:handle`** (own layout, no chrome). Global-search `projects` provider registered. Dashboard `projects` widget now shows real data. Verified: full CRUD + public/private filtering in browser. |
| 7 | Projects | ✅ done | `Task` + `Milestone` models. `task.service` (crudService + `move` w/ rank shift, `logTime`, DONE↔completedAt, `standalone`/`due` filters, **progress rollup → Project.progress**). `project.service` extended: `board`, `analytics` (status/priority/cycle-time/14-day completions), `getActivity`, `getOneWithCounts`, cascade delete. `milestone.service`. Routes: `/api/tasks` (CRUD + `/:id/move` + `/:id/time`), `/api/projects/:id/{board,analytics,activity,milestones}`. `tasks` search provider + dashboard `tasks` widget wired. FE: `/projects` list, `/projects/:id` detail (Board/List/Milestones/Activity/Analytics/Settings tabs), `@dnd-kit` Kanban, task + milestone + project modals via `DynamicForm`. Verified: CRUD, progress rollup, status changes, analytics, milestones in browser + curl. |
| 8 | Tasks | ✅ done | Dedicated `/tasks` page — global list across all projects + standalone. `task.service.list` gained `due=today` (alongside existing `due=overdue`). FE `features/tasks/` (`hooks.js` = `useTasks`, `buckets.js` = due/project/status grouping). Page: quick-add (Enter), filters (status/priority/project/standalone/search), Group-by (due date / project / status), Show-done toggle, checkbox→DONE, edit modal (reuses `taskFields` + a Project select). `/tasks` in `NAV` + `App.jsx` route + command-palette `create:task` now enabled → `/tasks`. Verified: quick-add, done toggle, due bucketing, all 3 groupings, filters in browser; `due=today`/`standalone` + standalone create via curl; no console errors. |
| 9 | Consistency / streaks | ✅ done | `Habit` (+ denormalised `stats` cache) + `HabitEntry` (`{habit,date}` unique, `date` = YYYY-MM-DD). `habit.service` — `crudService` base + flat→nested `frequency` mapping, `check`/`uncheck` (upsert entry → `recomputeStats`), `heatmap(from,to)`, cross-habit `stats()`. Streak engine: consecutive-day runs for daily habits (frequency.days = rest days that don't break it), consecutive-week runs meeting `target` for weekly. `/api/habits` CRUD + `POST|DELETE /:id/check` + `GET /:id/heatmap` + `GET /stats`. Dashboard `streak` provider now live. FE `features/consistency/` (`hooks.js`, `config.js`, `Heatmap.jsx` = GitHub-style year grid). `/consistency` page: 4 stat cards, habit rows with a clickable last-14-days strip + expandable full heatmap, create/edit modal. `create:habit` command enabled. `seed:dev` seeds 2 sample habits with history. Verified: daily + weekly streak math via curl, check/uncheck/create in browser, dashboard widget, no console errors. |
| 10 | Notes / knowledge base | ✅ done | `Note` model (`body` markdown, `folder` string, `tags[]`, `favorite`, `archived`, `links[]` = outgoing `[[wiki-links]]` derived on save, `excerpt` derived). `note.service` — `crudService` base + `resolveLinks`/`deriveExcerpt`/`backfillIncomingLinks` on create/update, `backlinks`, `graph` (nodes+edges+degree), `folders` (aggregate w/ counts), `ask` (keyword-search stub → phase-20 RAG). `/api/notes` CRUD + `GET /:id/backlinks` + `GET /graph` + `GET /folders` + `POST /ask` (aiLimiter). `notes` search provider + dashboard `notes` widget wired. FE `features/notes/` — `hooks.js`, `Markdown.jsx` (dependency-free renderer, `[[links]]` clickable), `NoteGraph.jsx` (circular-layout SVG, no physics dep). `/notes` list page (folder rail, favorites/archived, search, Notes/Graph/Ask tabs) + `/notes/:id` editor (keyed remount, debounced autosave, edit/preview toggle, inline meta toolbar, backlinks). `create:note` command enabled. `seed:dev` seeds 3 linked notes. Verified: wiki-link resolution both directions, backlinks, graph, ask, autosave, markdown preview in browser + curl; no console errors. |
| 11 | Files | ✅ done | Storage-driver abstraction `BE/src/storage/` (`BaseStorage` + `local.driver` disk impl + registry keyed by `STORAGE_DRIVER`; bytes never in Mongo, only `storage{driver,key,bucket}` pointer). `File` model (sha256 `checksum`, `mime`/`ext`/`size`, `folder`, `tags`, `archived`, `linkedProjects/Notes`; `storage` stripped from toJSON). `file.service` — `crudService` base + `upload` (multer memory → driver.save + activity), `openStream`, `setArchived`, `folders`/`usage` aggregates, cascade byte-delete. `middleware/upload.js` wraps `multer` (memory, `MAX_UPLOAD_MB` limit, MulterError→ApiError). `/api/files` CRUD + `POST /` (multipart) + `GET /:id/download` + `GET /:id/preview` (inline, previewable types only, 415 otherwise) + `POST /:id/archive` + `GET /folders`. `files` search provider + dashboard `files` widget wired. FE `features/files/hooks.js` (`useFiles` w/ FormData upload, `fileUrl` helper), `pages/Files.jsx` — folder rail + usage, drag-drop + picker upload, list w/ type icons, image/pdf/text preview modal, download link, rename/tag modal, archive, delete. `/files` route; removed from `App.jsx` SECTIONS. `STORAGE_DRIVER`/`UPLOAD_DIR`/`MAX_UPLOAD_MB` added to env + `.env.example`. New dep: `multer@2`. Verified: upload (txt+png), download headers, image+text preview, folders/usage, rename, archive, delete + disk cleanup — browser + curl; no console errors. |
| 12 | Calendar | ✅ done | `CalendarEvent` model (start/end/allDay, structured `recurrence{freq,interval,until,count,byWeekday}`, `exdates[]`, `recurrenceParent`/`originalStart` for overrides, `reminders[{minutesBefore,method}]`, `source`/`externalId`/`rrule` reserved for the Google seam). `utils/recurrence.js` — dependency-free occurrence expander (daily/weekly/monthly/yearly + interval + until/count; `byWeekday` reserved). `calendar.service` — `listEvents(from,to)` (expands recurrences, merges overrides, honours exdates), `agenda`, `create`, `update`/`remove` with `scope` = all\|this\|future (this → exdate + optional override event; future → cap `until` + spawn a new series). `/api/calendar/events` CRUD + `?scope=&occurrenceStart=` + `GET /agenda`. `events` search provider + dashboard `calendar` widget wired. FE `features/calendar/` — `hooks.js`, `config.js`, `EventForm.jsx` (datetime-local, colour, repeat, reminder, "apply to series" scope). `pages/Calendar.jsx` — Month grid, Week/Day time-grid (lane-split overlaps), Agenda (day-grouped), period nav + view switcher. `create:event` command enabled. `seed:dev` seeds 3 events (daily + weekly + one-off). Verified: recurrence expansion, delete-this / edit-future, all 4 views, create/edit in browser + curl; no console errors. |
| 13 | Finance | ✅ done | Unified `Transaction` model (`kind: income\|expense` — `/income` & `/expense` routes are thin filters, deviates from DB.md's split Income/Expense for less duplication), `Budget` (per category+period, uniq), `RecurringTransaction` (flat freq/interval + `nextRunOn`; no cron — `POST /recurring/:id/run` materialises manually). `finance.service` — tx CRUD (`crudService`, category-populated), budget upsert, recurring CRUD + `runRecurring` (creates tx, advances nextRunOn), `summary(from,to)` (income/expense/net + byCategory + budget-vs-actual), `trends(months)` (monthly series). `/api/finance/*` — summary, trends, categories (proxy to categoryService kind=finance), income/expense CRUD, `/transactions/:id`, budgets CRUD, recurring CRUD + run. Dashboard `finance` widget wired (MTD income/expense/net + overBudget count). FE `features/finance/` (`hooks.js`, `config.js`), `pages/Finance.jsx` — Overview (stat cards + **recharts** BarChart trends + category bars + budget progress), Transactions (income/expense toggle, add/edit modal), Budgets (progress + set), Recurring (due indicator + Run). `create:expense`/`create:income` commands enabled. `seed:dev` seeds 1 income + 5 expenses + 2 budgets + 1 recurring. First recharts usage — needs `isAnimationActive={false}` on `<Bar>` (bars render at 0 height otherwise under React 19). Verified: summary/trends/budgets math, recurring run, all 4 tabs, add tx in browser + curl; no console errors. |
| 14 | Bookmarks | ✅ done | `Bookmark` model (url, title, description, notes, `category`→Category, folder, tags, favorite, archived, `favicon`, `siteName`, `aiSummary{text,generatedAt}`). `utils/linkPreview.js` — SSRF-guarded server-side fetch (http(s) only, blocks private/loopback/link-local incl. post-redirect re-check, 6s timeout, 2 MB cap) → extracts og:/meta title, description, site name, favicon, lede text. `bookmark.service` — `crudService` base + `create` (best-effort enrich on save, never blocks), `summarize` (re-fetch → store page description/lede as `aiSummary`; real LLM summary is phase 20), `folders` aggregate. `/api/bookmarks` CRUD + `POST /:id/summarize` (aiLimiter) + `/folders`. `bookmarks` search provider + dashboard `bookmarks` widget wired. FE `features/bookmarks/hooks.js`, `pages/Bookmarks.jsx` — folder rail + favorites/archived, search, card grid (favicon w/ Globe fallback, title link, description/summary, tags), per-card summarise/edit/archive/delete + favorite toggle, add modal (URL-only → server enriches). `create:bookmark` command enabled. `seed:dev` seeds 3 (pre-filled to skip live fetch). Verified: add + live enrichment (MDN → real title/favicon/description), SSRF guard (localhost falls back, doesn't fetch), summarise, folders, all in browser + curl; no console errors. |
| 15 | Calls / interactions | ✅ done | `Contact` (name/company/role/email/phone/linkedinUrl/tags/notes/`lastInteractionAt`) + `Interaction` (`contact`, `type` CALL/MEETING/EMAIL/INTERVIEW/NETWORKING/OTHER, date, purpose, notes, outcome, `followUpDate` + `followUpDone`, `project`). `contact.service` — one service for both: `crudService` contact base + `getContact` (contact + its interactions), cascade delete, interaction CRUD that recomputes `Contact.lastInteractionAt`, `timeline` (recent feed + open follow-ups), `followUp=due|open` list filter. Routes `/api/contacts` (CRUD) + `/api/interactions` (CRUD + `GET /timeline`), both mounted from one `contact.routes.js` exporting `{contacts, interactions}` routers. `contacts` + `interactions` search providers. Dashboard `calls` widget wired (recent + followUpsDue). FE `features/calls/hooks.js`, `pages/Calls.jsx` — Contacts tab (avatar cards, detail modal w/ interaction history + follow-up toggle + delete/edit), Timeline tab (follow-ups card + day-grouped feed), "Log interaction" modal (contact picker when opened globally). `create:call` command enabled. `seed:dev` seeds 2 contacts + 3 interactions. Verified: contacts CRUD, interaction logging → lastInteractionAt recompute, timeline, follow-up filter, cascade delete — browser + curl; no console errors. |
| 16 | Reminders | ✅ done | `Reminder` model — all `REMINDER_TYPE` (ONE_TIME/RECURRING/DEADLINE/FOLLOW_UP/HABIT) + `REMINDER_STATE` (PENDING/COMPLETED/SNOOZED/CANCELLED), `dueAt`, structured `recurrence{freq,interval}` (not rrule — consistent w/ calendar), `channels[]`, `relatedType`/`relatedId`, `lastNotifiedAt`. `reminder.service` — `crudService` base + `list` (calls `syncDue` first; `?due=overdue\|today\|week\|upcoming`), **`syncDue`** = lazy no-cron notification materialisation: on every list, any PENDING/SNOOZED reminder past its effective-due (snooze overrides dueAt) that hasn't been notified since → `notificationService.deliver` per channel + set `lastNotifiedAt` (this connects the phase-5 pluggable notification layer). `complete` (recurring → advance dueAt + reset PENDING; else COMPLETED), `snooze({minutes\|until})`, `cancel`, `upcomingSummary` for the dashboard. Routes `/api/reminders` CRUD + `/:id/{complete,snooze,cancel}`. Dashboard `reminders` widget wired (overdue/today counts + upcoming). New nav entry `/reminders` (BellRing). FE `features/reminders/hooks.js`, `pages/Reminders.jsx` — filter tabs (Active/Today/Upcoming/Done), rows w/ complete checkbox, snooze dropdown (10m/1h/3h/tomorrow-9am), cancel, delete, type + recurrence badges; add/edit modal. **`DynamicForm` gained a `datetime` field type** (`datetime-local` ↔ ISO). `create:reminder` command → `/reminders`. `seed:dev` seeds 3. Verified: create, syncDue fires in-app notifications, complete-recurring advances a week & stays active, snooze, due filters — browser + curl; no console errors. |
| 17 | Prompt library | ✅ done | `Prompt` (title, body working-copy, `category`, tags, `variables[{name,description,default}]`, `model`, `currentVersion`, `rating`, `favorite`, `archived`) + `PromptVersion` (`{prompt,version}` uniq snapshot w/ changelog + createdBy). `prompt.service` — `crudService` base + `reconcileVariables` (auto-detects `{{name}}` from body on create/update, merges with declared), `snapshot`/`saveVersion` (bump currentVersion + snapshot), `listVersions`, `restore(v)` (loads old body → new version "Restored from vN"), `duplicate` ("Copy of X" + own v1), `improve({body,goal})` — heuristic (role/format/constraints/length/vars checks → suggestions + conservatively-scaffolded `revised`, `pending:true`, real agent = phase 20). Routes `/api/prompts` CRUD + `/:id/{duplicate}` + `GET|POST /:id/versions` + `POST /:id/restore/:v` + `POST /improve` (aiLimiter). `prompts` search provider. FE `features/prompts/hooks.js` (+ `renderPrompt(body,vars,values)` FE-side `{{}}` templating), `pages/Prompts.jsx` (list, mono previews, favorites/archived), `pages/PromptDetail.jsx` (keyed editor: title/body, Save / Save-as-version / Improve, Variables fill panel → live Preview + Copy, rating stars, favorite, duplicate, delete, collapsible version history w/ restore). `create:prompt` command. `seed:dev` seeds 2. Verified: create auto-detects vars, save-version/restore/duplicate, improve heuristic, live preview substitution — browser + curl; no console errors. No prompts dashboard widget (not in DEFAULT_LAYOUT). |
| 18 | Analytics | ✅ done | `analytics.service` — a metric registry (`tasks.completed`/`created`, `habits.completions`, `notes.created`, `finance.expense`/`income`, `activity.total`) each running one `$dateTrunc`-grouped aggregation (`startOfWeek: "monday"` to match the JS bucketer). `series(metric, {grain,from,to})` is a **rollup cache**: reads `AnalyticsRollup` for the range, recomputes only missing + current-period buckets, `bulkWrite` upserts them (TTL index auto-expires stale ones). `overview(grain)` — 6 metrics × 12 buckets + current-vs-previous deltas. `heatmap(kind)` — day-grain year series → `{date,value}` for the GitHub-style grid. `github()` — stub (phase 19). Routes `/api/analytics` — `GET /overview`, `/github`, `/heatmap/:kind`, `/:metric` (last). Dashboard `productivity` provider filled (`tasksCompleted7d` via analytics series + `hoursTracked7d` from Task.actualMinutes). FE `features/analytics/hooks.js` + `pages/Analytics.jsx` — weekly/monthly toggle, 6 stat tiles w/ trend deltas, recharts `ComposedChart` (task/habit bars + activity line), money `BarChart`, GitHub stub card, contribution `Heatmap` (reuses `features/consistency/Heatmap`, now value-scaled) w/ activity/tasks/habits toggle. `Finance` + `Analytics` route components `React.lazy`-loaded → main bundle 978→628 KB. Verified: overview totals/deltas, per-metric series, rollup cache, heatmap, dashboard widget — browser + curl; no console errors. |
| 19 | Integrations | ✅ done | `Integration` model (per-user per-provider, encrypted `secret` blob via `utils/crypto`, stripped from JSON). `registry.js` — catalogue w/ `authKind` (oauth\|token\|manual) + lazy connector instances. `integration.service` — `list` (catalogue × connection status + `needsCredentials`), `connect` (oauth → signed-JWT-`state` consent URL; token → validate + store; manual → n/a), `handleCallback` (verify state → exchange → store), `sync`, `disconnect`; connectors get a `ctx` w/ `readSecret`/`storeSecret`. **GitHub** (`github.integration.js`) — PAT-based (no OAuth app), `sync` aggregates `/users/:login/events` into daily `github.contributions` `AnalyticsRollup` rows → feeds `analytics.service.github()`. **Google** (`google.integration.js`, one class for gmail+gcal) — bare OAuth2 + REST (no `googleapis` dep): `getAuthUrl`, `handleCallback`, `refreshTokens`, gcal `sync` → upserts `CalendarEvent`(source:google), gmail `sync` → `EmailThread`. Guarded — `connect` returns the URL without creds, callback errors clearly. Routes `/api/integrations` (`GET /`, `POST /:provider/connect`, `GET /callback` [no session auth], `POST /:provider/sync`, `DELETE /:provider`). `/api/email` — `EmailThread` model + `GET /threads`, `/threads/:id`, `POST /:id/{important,followup,summarize,extract-tasks}` (last two heuristic stubs → phase 20). `/api/linkedin` — **manual tracker**: `LinkedinProfile` (followers/connections/ssi + auto `snapshots[]` on change) + `LinkedinItem` (kind idea\|draft), `GET|PUT /profile`, `GET|POST|PATCH|DELETE /content-ideas` + `/post-drafts`. FE: `/integrations` page (connect cards w/ PAT input + OAuth redirect + sync/disconnect + callback banner from `?integration=` params) + `/linkedin` page (stat tiles + follower sparkline + idea/draft columns). New nav entry `/integrations` (Plug). `dashboard`/`analytics` GitHub stubs now read real data when connected. Verified: integrations list, GitHub bad-token → clean error, gcal connect → consent URL w/ state, LinkedIn profile+snapshot+items CRUD, email empty — browser + curl; no console errors. Gmail/GCal live sync untested (no credentials). |
| 20 | AI agent system | ✅ done | `services/ai.service.js` — LLM abstraction over `@anthropic-ai/sdk`: `complete({system,prompt,model,maxTokens})` lazy-inits the client from `AI_API_KEY`; **no key → deterministic `mock` provider** (placeholder text + bulleted echo, tagged `provider:"mock"`), never throws. `isConfigured()` / `provider()`. `Agent` model (per-user, uniq `{user,key}` — `enabled`, `permissions[]` ∈ `ALL_PERMS`, `config{model,temperature,extraInstructions}`, `lastRunAt`). `AgentExecution` model (run log — `status` running/succeeded/failed, `input`, redacted `output`, `toolsUsed[]`, `permissionsUsed[]`, `tokens`, `provider`, `error`, `durationMs`; 90-day TTL on `startedAt`). `agents/permissions.js` (already existed) — 11 read/write scopes, `OPT_IN=[READ_FINANCE]`, **no vault scope by design**. `agents/contextBuilders.js` — `buildContext(userId, granted)` assembles a permission-gated data snapshot (projects+tasks / habits / calendar / finance / notes / portfolio, + always `activity.recent`), each block gated on its scope. `agents/GenericAgent.js` — one config-driven impl extending the existing `BaseAgent` (enforces `requiredPermissions ⊆ granted`, blocks `FORBIDDEN_MODULES` = vault/VaultItem/Session); `run()` builds system prompt from the catalogue's `systemInstructions` + user's `extraInstructions`, user prompt = request + JSON snapshot (12 k cap) → `aiService.complete`. `agents/registry.js` rewritten — 8-entry catalogue (daily-review, productivity, project, career, study, finance, knowledge, goal), each `systemInstructions` + `requiredPermissions` + `optionalPermissions`; `getImpl(key)` memoises `new GenericAgent(def)`. `services/agent.service.js` — `list` (catalogue × Agent docs + status ready/needs-permissions/disabled), `getOne` (+ last 10 executions, `aiConfigured`), `configure` (rejects perms outside the agent's allowed set), `run` (loads doc → checks enabled → `AgentExecution` "running" → `impl.execute` → update status/output/tokens/duration → `agent.executed` activity), `listExecutions`, `getExecution`, `latestDailyReview` (dashboard). `controllers/agent.controller.js` + `routes/agent.routes.js` → `/api/agents` (`GET /`, `GET /executions/:id`, `GET /:key`, `PATCH /:key`, `POST /:key/run` [aiLimiter], `GET /:key/executions`). Phase-19 heuristic stubs now call `aiService` when configured: `note.service.ask` (LLM answer else keyword search), `prompt.service.improve` (LLM rewrite else heuristic), `bookmark.service.summarize` (LLM summary of page text else description). Dashboard `ai` widget reads `latestDailyReview` → up-to-5 bullets. FE `features/agents/hooks.js` (`useAgents`, `useAgent` — configure/run mutations, run invalidates `['dashboard']`, `permLabel`), `pages/Agents.jsx` — agent card grid + `<AgentPanel>` (enable toggle, per-scope checkboxes w/ "· required", extra-instructions textarea w/ onBlur save, input + Run gated on `status==='ready'`, result via `<Markdown>`, recent-runs list). `App.jsx` `/agents` route; `lib/commands.js` `action:ask-ai` enabled → `/agents`. `.lean()` bypasses the toJSON `_id→id` transform — `getOne`/`listExecutions` map `id: String(e._id)` manually. Verified: agents list (8), PATCH daily-review (enable + 3 perms → "ready"), run (mock provider, execution logged), disabled-agent run rejected, cross-agent permission rejected (READ_FINANCE on project agent), notes/ask mock path, dashboard ai widget — browser + curl; eslint + vite build clean; no console errors. **Real Anthropic calls need `AI_API_KEY` in BE/.env — until then every agent/AI feature returns a labelled mock.** |
| 21 | Security hardening | ✅ done | **Password vault** — envelope encryption in `utils/vaultCrypto.js`: passphrase → `scrypt(N=2^15, + VAULT_PEPPER, per-vault salt)` → KEK → AES-256-GCM wraps a random 256-bit DEK (`VaultKey.wrappedDek` + `check` blob); DEK encrypts every `VaultItem.secret` / `.notesEnc` (both `select:false`, stripped from toJSON). `services/vaultSession.js` = in-memory DEK cache, 15-min sliding idle TTL, cleared on lock/exit — the passphrase and KEK are never stored or logged. `vault.service` — `status`, `setup` (one-time), `unlock` (verify via `check`), `lock`, `changePassphrase` (**re-wraps the DEK only — item ciphertext untouched**), item CRUD (writes/reveal need an unlocked vault → 423 `VAULT_LOCKED`; wrong passphrase → 401 `VAULT_BAD_PASSPHRASE`), stateless `generate` (crypto-random password) + `strength` (0–4 heuristic, no zxcvbn dep). `/api/vault` (`GET /status`, `POST /setup|unlock|lock|passphrase` [vaultLimiter], `POST /generate|strength`, `GET /`, `POST /`, `GET /:id/reveal`, `PATCH|DELETE /:id`). Vault is barred from: pino logs (redaction), global search (fixed `SEARCHABLE_TYPES`), every AI agent (`FORBIDDEN_MODULES` += VaultKey/vaultSession), data export unless `?includeVault=encrypted`. **Rate-limit tuning** — added `vaultLimiter` (15/15min) + `dataLimiter` (20/hr). **pino redaction audit** — `utils/logger.js` paths expanded: csrf/set-cookie headers, `req.body.{currentPassword,newPassword,code}`, all `*.passphrase`/`*.wrappedDek`/`*.dek`/`*.iv`/`*.tag`/`*.notesEnc`/`*.backupCodes`/`*.apiKey`. **`npm run security-review`** — `src/scripts/securityReview.js`: npm audit (prod deps), default/empty secret detection in `.env`, hardcoded-secret regex scan of `src/`, prod-hostile config checks, `.env` gitignore check; blocks on HIGH/CRITICAL. Root `npm run security-review` proxies it. **CSRF/XSS review** → `docs/SECURITY.md` (full threat model + every control). **Settings** — `settings.service` + `/api/settings` (`GET /`, `PATCH /profile|appearance|notifications|ai`); `User.preferences.notifications` added. **Data portability** — `data.service` + `/api/data` (`GET /export` streams a full-account JSON archive as a download, vault excluded by default / ciphertext-only with `?includeVault=encrypted`; `POST /import` [12mb parser] additive merge for notes/bookmarks/prompts/tasks/contacts/categories, never deletes, skips dups). `TRUST_PROXY` env wired into `app.set("trust proxy")`. FE `features/vault/hooks.js` + `pages/Vault.jsx` (setup/unlock gate → search + item list, detail modal w/ reveal+copy+show-toggle, add/edit modal w/ generator + lazy secret pre-fill, passphrase-rotate modal, lock button), `features/settings/hooks.js` + `pages/Settings.jsx` (6 tabs — Profile/Appearance[live theme]/Notifications/AI/Security[stats + password change + sessions + vault link]/Data[export/import]). New nav `/vault` (KeyRound); `/settings` now a real page (removed `App.jsx` SECTIONS + `pages/Placeholder.jsx` deleted). Verified: full vault lifecycle (setup→create→list metadata-only→reveal→lock→423→wrong-pass 401→unlock→rotate→still decrypts), no plaintext in either export, import skips dups, all settings PATCH, `security-review` clean — curl + browser; eslint + vite build + BE load clean; no console errors. |
| 22 | Production deployment | ✅ done | `BE/Dockerfile` (node:22-alpine, multi-stage, non-root `app` user, `HEALTHCHECK` → `/api/health`), `BE/.dockerignore`. `FE/Dockerfile` (Vite build stage → `nginx:1.27-alpine`, `VITE_API_URL` build arg baked at build time), `FE/nginx.conf` (SPA fallback, `/assets/*` immutable cache, `/api/*` → `proxy_pass http://api:4000`, security headers), `FE/.dockerignore`. Root `docker-compose.yml` — `mongo` (8.2, cache-capped, healthcheck) + `api` (env_file, depends_on healthy mongo, `uploads` volume) + `web` (build arg, publishes `:8080`); documented swap to Mongo Atlas. `docs/DEPLOYMENT.md` — prereqs, compose quick path, secret generation + prod env table (NODE_ENV/CLIENT_ORIGIN/COOKIE_SECURE/TRUST_PROXY/ALLOW_REGISTRATION/JWT_*/VAULT_PEPPER), split deployment (API on a container host, web on a CDN), Atlas setup + backups + one-time `syncIndexes`, monitoring (health/pino/uptime/429-means-TRUST_PROXY), post-deploy checklist. `BE/.env.example` — production notes (CLIENT_ORIGIN, TRUST_PROXY, VAULT_PEPPER "back it up or lose the vault"). API already had graceful shutdown (SIGTERM drain) + `autoIndex:false` in prod from earlier phases. Verified: `node -e "require('./src/app')"` OK with `TRUST_PROXY`; compose/Dockerfile syntax reviewed (not built — no Docker daemon in the dev env). |
| 23 | Chat assistant + voice | ✅ done | **Multi-provider AI** — `services/ai.service.js` rewritten: `AI_PROVIDER` = `anthropic` (SDK) \| `openai` \| `gemini` (both bare `fetch`, no new dep), one `AI_API_KEY`; new `chat({system, messages, tools})` with a normalised transcript + per-provider tool-call adapters (Anthropic `tool_use`/`tool_result`, OpenAI `tool_calls`/`role:tool`, Gemini `functionCall`/`functionResponse`); `complete()` unchanged; `mock` fallback when no key; auto-falls-back to mock on a provider error. `env.js` — `AI_PROVIDER` enum, `AI_MODEL` now optional (blank → provider default: claude-sonnet-5 / gpt-4o-mini / gemini-2.0-flash). **Assistant** — `assistant/tools.js` = 22-tool catalogue (search, today_briefing, tasks CRUD+complete+delete, notes create/list/delete, reminders create/list/complete, calendar list/create, finance add_transaction/summary, projects list/create, habits list/check, add_bookmark, log_call) all through the owner-scoped services (validation + activity + rollups still fire; **vault/auth/session have no tools — unreachable**). `assistant/assistant.service.js` — `chat(user, {message, history})` runs a ≤6-round server-side tool loop, last round forces a text answer; stateless (client replays `history`, capped 20 turns); returns `{reply, actions[], history, provider, model}`. `services/briefing.service.js` — `build(user)` = time-of-day greeting + today's tasks/overdue/events/reminders/habits + a one-line summary. `controllers/assistant.controller.js` + `routes/assistant.routes.js` → `/api/assistant` (`GET /briefing`, `GET /suggestions`, `POST /chat` [aiLimiter, zod-validated history]). FE — `hooks/useSpeech.js` (Web Speech API: `SpeechRecognition` mic→text + `speechSynthesis` text→voice, `supported`/`canSpeak` graceful-degrade), `features/assistant/hooks.js` (`useAssistantUI` zustand open/close store, `useBriefing`, `useSuggestions`, `useAssistantChat` — client-side message list, replays history, `qc.invalidateQueries()` after any successful tool action), `components/Assistant.jsx` (floating sparkle button + slide-out panel: message list w/ `<Markdown>`, tool-action chips, suggestion chips, textarea w/ Enter-to-send, mic button, voice-reply toggle w/ TTS, new-conversation reset; `⌘⇧K` hotkey). Mounted in `AppLayout`. `pages/Dashboard.jsx` — greeting/date/summary now from `useBriefing`, clickable briefing banner opens the assistant seeded with "Summarise what's on my plate today". `lib/commands.js` — `action:ask-ai` ("Ask the assistant") now opens the panel instead of navigating; `CommandPalette` passes an `assistant` handle into `run()`. **Full CRUD incl. deletes** by design (user choice) — the assistant acts as the user, no per-tool permission gate; risk mitigated by the fixed tool list (no vault/auth) + delete-only-when-asked system prompt. Verified: multi-provider adapters + tool loop unit-tested with a stubbed provider (create_task tool actually created + cleaned up a DB row), `/briefing` + `/suggestions` + `/chat` (mock) via curl, browser — floating button → panel → send → reply + reset, Dashboard greeting/banner, no console errors; eslint + vite build + BE load + security-review all clean. **Real answers + tool execution need `AI_API_KEY`** (any of the 3 providers) — without it the assistant returns a labelled placeholder and runs no tools. |

## Phase 23 — delivered file map

Backend: rewritten `services/ai.service.js` (multi-provider `chat()` + adapters
+ **per-user config resolution**: `resolveConfig(userId)` merges the user's saved
key over env, 60 s TTL cache, `bustConfig`, `hasKey`/`providerFor`);
`services/briefing.service.js`; `assistant/tools.js` (22-tool catalogue);
`assistant/assistant.service.js` (tool loop); `controllers/assistant.controller.js`;
`routes/assistant.routes.js` → `/api/assistant`. **Settings → AI integration**:
`models/User.js` — `aiSettings.{provider,model}` + top-level `aiApiKeyEnc`
(AES-256-GCM blob, `select:false`, stripped from `toJSON`; top-level to dodge a
Mongoose nested-Mixed path collision); `services/settings.service.js` —
`updateAi` encrypts/clears the key + `aiService.bustConfig`, `get` exposes a
`…last4` hint + `effectiveProvider` + `defaultModels`, `testAi` fires one real
request; `settings.{validators,controller,routes}` — `POST /settings/ai/test`
(`aiLimiter`). Edited: `config/env.js` (`AI_PROVIDER` enum, `AI_MODEL` optional),
`utils/logger.js` (redact `aiApiKeyEnc`), the 3 stub services + `GenericAgent` +
`assistant.service` now thread `userId` into `aiService`, `routes/index.js`,
`BE/.env.example`.

Frontend: `hooks/useSpeech.js` (Web Speech API); `features/assistant/hooks.js`
(zustand UI store + chat/briefing hooks); `components/Assistant.jsx` (floating
panel + voice + "no key" banner → Settings). Edited: `layouts/AppLayout.jsx`
(mount `<Assistant/>`), `pages/Dashboard.jsx` (briefing greeting + banner),
`pages/Settings.jsx` — **AI tab rebuilt**: provider picker, encrypted API-key
field (hint + "Remove key"), model override, "Test connection" with result;
`features/settings/hooks.js` (`testAi`), `lib/commands.js` (`ask-ai` opens the
panel), `components/CommandPalette.jsx` (pass `assistant` handle). New dep used:
`zustand` (was already installed).

Notes: `AI_PROVIDER` picks anthropic/openai/gemini — one key, no new package
(openai + gemini go over `fetch`). **Set it in Settings → AI (stored encrypted)
or via `AI_*` env; the per-user setting wins.** The assistant runs a
**server-side** tool-calling loop (≤6 rounds) and is stateless — the client
replays a capped history. It acts with the user's full authority
(create/update/**delete**), but the tool list is fixed and contains no
vault/auth/session tools, so those stay unreachable. With no key anywhere the
assistant returns a labelled placeholder and executes no tools. `⌘⇧K` toggles
the panel; the mic button needs a Chromium-based browser (Web Speech API).

## Phase 22 — delivered file map

`BE/Dockerfile`, `BE/.dockerignore`; `FE/Dockerfile`, `FE/nginx.conf`,
`FE/.dockerignore`; root `docker-compose.yml`; `docs/DEPLOYMENT.md`.
Edited: `BE/.env.example` (prod notes), `BE/src/config/env.js` + `BE/src/app.js`
(`TRUST_PROXY`).

Notes: `VITE_API_URL` is baked into the web bundle at build time — the compose
`web` service and `FE/Dockerfile` take it as a build arg (default `/api`, which
the nginx `/api/*` proxy serves same-origin, so production has no CORS). The
bundled `mongo` service is for self-hosting; for Atlas, drop it and set
`MONGO_URI`. Images were not built here (no Docker daemon in the dev env) —
syntax reviewed only.

## Phase 21 — delivered file map

Backend: `utils/vaultCrypto.js` (envelope primitives + password tools);
`models/{VaultKey,VaultItem}.js`; `services/{vaultSession,vault,settings,data}.service.js`;
`validators/{vault,settings}.validators.js`; `controllers/{vault,settings,data}.controller.js`;
`routes/{vault,settings,data}.routes.js` → `/api/vault`, `/api/settings`, `/api/data`.
`scripts/securityReview.js` (+ `npm run security-review` in `BE/package.json` and root).
Edited: `middleware/rateLimiter.js` (`vaultLimiter`, `dataLimiter`),
`utils/logger.js` (redaction paths), `agents/permissions.js` (`FORBIDDEN_MODULES`),
`models/User.js` (`preferences.notifications`), `constants/index.js`
(`CATEGORY_KIND` += vault), `routes/index.js`.

Frontend: `features/vault/hooks.js`, `pages/Vault.jsx`;
`features/settings/hooks.js`, `pages/Settings.jsx`. Edited: `App.jsx` (routes,
removed SECTIONS + `Placeholder` import), `lib/nav.js` (`/vault` entry, Settings
phase), `lib/commands.js` (`/vault` icon). Deleted: `pages/Placeholder.jsx`.

Docs: `docs/SECURITY.md`.

Notes: envelope encryption — `VAULT_PEPPER` (already in env schema) hardens the
KEK KDF; losing it makes every vault entry unrecoverable. `vaultSession` is a
single-process in-memory map (15-min sliding TTL) — a horizontally-scaled API
needs a shared store. `.lean()` bypasses `select:false`, so the encrypted data
export explicitly `.select("+secret +notesEnc +wrappedDek +check")`. The vault is
structurally unreachable by agents (`FORBIDDEN_MODULES`), search, and logs.

## Phase 20 — delivered file map

Backend: `services/ai.service.js` (LLM abstraction + mock fallback);
`models/{Agent,AgentExecution}.js`; `agents/{contextBuilders,GenericAgent}.js`
+ rewritten `agents/registry.js` (8-agent catalogue); `services/agent.service.js`;
`controllers/agent.controller.js`; `routes/agent.routes.js` (inline zod schemas)
→ `/api/agents`. Edited: `services/{note,prompt,bookmark}.service.js`
(phase-19 stubs now use `aiService` when configured), `services/dashboard.service.js`
(`ai` widget → `agentService.latestDailyReview`), `routes/index.js`.
`agents/{BaseAgent,permissions}.js` already existed from earlier scaffolding.
New dep: `@anthropic-ai/sdk`. `.env.example` — `AI_API_KEY` / `AI_MODEL`.

Frontend: `pages/Agents.jsx`; `features/agents/hooks.js`. `App.jsx` — `/agents`
route (removed from `SECTIONS`). `lib/commands.js` — `action:ask-ai` enabled.

Notes: agents are catalogue definitions × per-user `Agent` docs — nothing runs
until the user enables an agent and grants its required scopes. `BaseAgent`
hard-blocks vault/session modules; there is deliberately **no vault permission
scope**. With no `AI_API_KEY` every AI path returns a deterministic mock tagged
`provider:"mock"` — the UI shows a "No AI key set" banner. `.lean()` results need
manual `id: String(_id)` mapping (toJSON transform is bypassed).

## Phase 19 — delivered file map

Backend: `models/{Integration,EmailThread,LinkedinProfile,LinkedinItem}.js`;
`integrations/{github,google}.integration.js` + rewritten `registry.js`;
`services/{integration,linkedin}.service.js`; `controllers/integration.controller.js`;
`routes/{integration,email,linkedin}.routes.js` → `/api/integrations`, `/api/email`,
`/api/linkedin`. `analytics.service.github()` now DB-backed.
`.env.example` — Google redirect URI corrected to the shared `/callback`.

Frontend: `pages/{Integrations,LinkedIn}.jsx`; `features/integrations/hooks.js`.
`App.jsx` — `/integrations` + `/linkedin` routes. `lib/nav.js` + `lib/commands.js`
+ `components/Launchpad.jsx` — Integrations entry.

Notes: OAuth `state` is a 10-min JWT signed with `JWT_ACCESS_SECRET` carrying
`{u: userId, p: provider}` — the `/callback` route has NO session auth. Tokens
are `JSON.stringify` → `crypto.encrypt` → stored on `Integration.secret`
(`select: false`). Google needs real credentials to complete a connection;
GitHub needs only a PAT. `googleapis` is deliberately NOT a dependency.

## Phase 18 — delivered file map

Backend: `services/analytics.service.js` (metric registry + rollup cache);
`validators/analytics.validators.js`; `controllers/analytics.controller.js`;
`routes/analytics.routes.js` → `/api/analytics`. `dashboard.service` `productivity`
provider. (`models/AnalyticsRollup.js` already existed from phase 5.)

Frontend: `pages/Analytics.jsx`; `features/analytics/hooks.js`.
`features/consistency/Heatmap.jsx` — added value-scaled intensity (`max` prop,
`color-mix`) while staying backward-compatible with the boolean `completed` habit use.
`App.jsx` — `Finance` + `Analytics` now `lazy()` + a `<Lazy>` Suspense wrapper;
removed `analytics` from `SECTIONS`.

Notes: `$dateTrunc` defaults to Sunday-anchored weeks — MUST pass
`startOfWeek: "monday"` to match `startOfPeriod()`, else every weekly bucket
misaligns and reads 0. Collector `to` must be the *end* of the last period, not
its start, or the current bucket is always empty. `GET /github` is a stub until
phase 19. No lint step ran in CI — `eslint`/`vite build` needed
`--max-old-space-size` / a killed stray vite due to machine RAM pressure.

## Phase 17 — delivered file map

Backend: `models/{Prompt,PromptVersion}.js`; `validators/prompt.validators.js`;
`services/prompt.service.js`; `controllers/prompt.controller.js`;
`routes/prompt.routes.js` → `/api/prompts`. `search/prompt.search.js` (+ require).
`scripts/seedDev.js` `seedPrompts()`.

Frontend: `pages/{Prompts,PromptDetail}.jsx`; `features/prompts/hooks.js`.
`App.jsx` `/prompts` + `/prompts/:id` routes, removed from `SECTIONS`.
`lib/commands.js` — `create:prompt` enabled.

Notes: `{{variable}}` templating is FE-side (`renderPrompt` helper) — no render
endpoint. `improve` is heuristic, not an LLM. Version snapshots are immutable;
"restore" always makes a new version rather than rewinding `currentVersion`.

## Phase 16 — delivered file map

Backend: `models/Reminder.js`; `validators/reminder.validators.js`;
`services/reminder.service.js`; `controllers/reminder.controller.js`;
`routes/reminder.routes.js` → `/api/reminders`. `dashboard.service` `reminders`
provider. `scripts/seedDev.js` `seedReminders()`.

Frontend: `pages/Reminders.jsx`; `features/reminders/hooks.js`.
`features/portfolio/DynamicForm.jsx` — added `datetime` field type.
`lib/nav.js` — new `/reminders` entry (BellRing icon, first real nav addition
since Tasks). `App.jsx` `/reminders` route. `lib/commands.js` — `create:reminder`
enabled + `/reminders` in NAV_ICONS. `components/Launchpad.jsx` — `/reminders` tint.

Notes: no cron — `syncDue()` runs on every `GET /api/reminders` and delivers the
in-app notification for anything overdue (deduped by `lastNotifiedAt`). Recurring
reminders use the same structured `recurrence` object as calendar, not rrule.
No `reminders` global-search type.

## Phase 15 — delivered file map

Backend: `models/{Contact,Interaction}.js`; `validators/contact.validators.js`;
`services/contact.service.js` (both resources); `controllers/contact.controller.js`;
`routes/contact.routes.js` (exports `{contacts, interactions}`) → mounted as
`/api/contacts` + `/api/interactions` in `routes/index.js`.
`search/contact.search.js` (registers `contacts` + `interactions`).
`dashboard.service` `calls` provider. `scripts/seedDev.js` `seedContacts()`.

Frontend: `pages/Calls.jsx`; `features/calls/hooks.js`. `App.jsx` `/calls` route,
removed from `SECTIONS`. `lib/commands.js` `create:call` enabled.

Notes: `Interaction` adds `followUpDone` (bool) beyond DATABASE.md so follow-ups
can be dismissed. `Linkedin` is NOT a lucide-react v1.42 export (brand icons
dropped) — used `ExternalLink` for the LinkedIn link. Build OOM'd twice mid-phase
from machine memory pressure (2 vite servers etc.) — killed the stray :5174 vite
(`taskkill /PID`), build then passed. FE bundle now ~978 KB.

## Phase 14 — delivered file map

Backend: `models/Bookmark.js`; `utils/linkPreview.js` (SSRF-guarded fetcher);
`validators/bookmark.validators.js`; `services/bookmark.service.js`;
`controllers/bookmark.controller.js`; `routes/bookmark.routes.js` → `/api/bookmarks`.
`search/bookmark.search.js` (+ require). `dashboard.service` `bookmarks` provider.
`scripts/seedDev.js` `seedBookmarks()`.

Frontend: `pages/Bookmarks.jsx`; `features/bookmarks/hooks.js`. `App.jsx`
`/bookmarks` route, removed from `SECTIONS`. `lib/commands.js` `create:bookmark`.

**Also this phase — "Launchpad" (iCloud-style app grid):** `components/Launchpad.jsx`
— a full-screen frosted-blur overlay with a grid of gradient app tiles (one per
`NAV` entry), a "Search apps" filter, click / Enter to open, ESC / backdrop to
close. Triggered by a grid button in `Topbar` (`onLaunchpad` prop) or `⌘⇧A`
(`useHotkey('mod+shift+a')` in `AppLayout`). Per-section tints live in the
component's `TINTS` map. Self-contained, no backend, no new deps.

Notes: `linkPreview` relies on Node's global `fetch` (Node 24 here). The
`data:`-favicon case from example.com is filtered. `summarize` is not an LLM —
it stores the page's own description / first ~600 chars.

## Phase 13 — delivered file map

Backend: `models/{Transaction,Budget,RecurringTransaction}.js`;
`validators/finance.validators.js`; `services/finance.service.js`;
`controllers/finance.controller.js`; `routes/finance.routes.js` → `/api/finance`.
`constants/index.js` — `TRANSACTION_KIND`/`BUDGET_PERIOD`/`RECURRENCE_FREQ` +
`budget.set` activity type. `dashboard.service` `finance` provider.
`scripts/seedDev.js` `seedFinance()`.

Frontend: `pages/Finance.jsx`; `features/finance/{hooks,config}.js`. `App.jsx`
`/finance` route, removed from `SECTIONS`. `lib/commands.js` — `create:expense` /
`create:income` enabled.

Notes: first **recharts** usage — the bundle is now ~950 KB (gzip ~285 KB);
consider `React.lazy` for Finance / Analytics pages when phase 18 lands.
`<Bar isAnimationActive={false}>` is required (React 19 + recharts 3 renders
animated bars stuck at 0 height). No `finance` global-search type (transactions
aren't content) — `SEARCHABLE_TYPES` unchanged.

## Phase 12 — delivered file map

Backend: `models/CalendarEvent.js`; `utils/recurrence.js`;
`validators/calendar.validators.js`; `services/calendar.service.js`;
`controllers/calendar.controller.js`; `routes/calendar.routes.js` → `/api/calendar`.
`search/calendar.search.js` (+ require). `dashboard.service` `calendar` provider.
`constants/index.js` — `CALENDAR_FREQ`/`CALENDAR_SOURCE`/`REMINDER_METHOD` +
`calendarEvent.updated` activity type. `scripts/seedDev.js` `seedCalendar()`.

Frontend: `pages/Calendar.jsx`; `features/calendar/{hooks,config}.js` +
`EventForm.jsx`. `App.jsx` `/calendar` route, removed from `SECTIONS`.
`lib/commands.js` `create:event` enabled. `widgetRegistry` calendar renderer
shows event dates + uses a composite React key (recurring occurrences share an id).

Also this phase — **fixed "Something went wrong" on login**: a second Vite dev
server on :5174 (auto-picked because :5173 was taken) hit the backend with an
`Origin` not in the CORS allowlist, and `cors()` threw an `Error` → 500 →
"Something went wrong". `app.js` now accepts any loopback origin in non-prod
(`localhost`/`127.0.0.1`/`[::1]` on any port) and rejects unknown origins with
`cb(null, false)` instead of throwing. `pages/Login.jsx` also maps network / 429 /
5xx failures to actionable messages.

## Phase 11 — delivered file map

Backend: `storage/{BaseStorage,local.driver,index}.js` (driver registry);
`models/File.js`; `validators/file.validators.js`; `services/file.service.js`;
`controllers/file.controller.js`; `middleware/upload.js` (multer wrapper);
`routes/file.routes.js` → mounted `/api/files`. `search/files.search.js` (+ require).
`dashboard.service` `files` provider. `config/env.js` + `.env.example` — storage vars.
New dep `multer@2` in `BE/package.json`.

Frontend: `pages/Files.jsx`; `features/files/hooks.js`. `App.jsx` `/files` route,
removed from `SECTIONS`.

Also this phase: `pages/Login.jsx` shows the seeded owner credentials as input
placeholders + a "fill" button, both `import.meta.env.DEV`-gated (stripped from prod
builds). Fixed a React-19 warning in `features/portfolio/DynamicForm.jsx` — it
spread `{key}` into a `<div>` instead of passing `key=` directly.

Notes: `<a href="/api/files/:id/download">` relies on the httpOnly cookie on a
same-origin (proxied) GET — works, but a plain link can't trigger the axios
refresh-retry, so a download after the 15-min access token expires fails until the
next in-app request refreshes it. Preview is inline for images/pdf/plain-text only.

## Phase 10 — delivered file map

Backend: `models/Note.js`; `validators/note.validators.js`; `services/note.service.js`;
`controllers/note.controller.js`; `routes/note.routes.js` → mounted `/api/notes`.
`search/notes.search.js` (+ require in `search/index.js`). `dashboard.service` `notes`
provider filled. `scripts/seedDev.js` `seedNotes()`.

Frontend: `pages/Notes.jsx` + `pages/NoteDetail.jsx`; `features/notes/{hooks.js,
Markdown.jsx, NoteGraph.jsx}`. `.prose-note` styles added to `index.css`.
`App.jsx` — `/notes` + `/notes/:id` routes, removed from `SECTIONS`.
`lib/commands.js` — `create:note` enabled.

Notes: markdown is a small hand-rolled renderer (headings, bold/italic, code,
lists, quotes, links, `[[wiki-links]]`) via escaped `dangerouslySetInnerHTML` —
swap for `react-markdown` if it outgrows this. Graph is circular-layout SVG, not
force-directed (no physics dep). `ask` is keyword search; real RAG is phase 20.
GOTCHA: `listQuery` caps `limit` at 100 — passing `limit: 200` from the FE 422s
the whole request (fixed the notes hook to 100).

## Phase 9 — delivered file map

Backend: `models/{Habit,HabitEntry}.js`; `validators/habit.validators.js`;
`services/habit.service.js` (streak engine + `stats` aggregator);
`controllers/habit.controller.js`; `routes/habit.routes.js` → mounted `/api/habits`
in `routes/index.js`. `dashboard.service` `streak` provider filled in.
`scripts/seedDev.js` extended with `seedHabits()`.

Frontend: `pages/Consistency.jsx`; `features/consistency/{hooks,config}.js` +
`Heatmap.jsx`. `App.jsx` — `/consistency` route added, removed from `SECTIONS`
placeholder list. `lib/commands.js` — `create:habit` enabled.

Notes: `date` is a `YYYY-MM-DD` string keyed on **UTC** calendar day — a latent
off-by-one for owners far from UTC (User.preferences.timezone exists, unused here;
revisit in phase 18). Weekly-habit streaks count consecutive ISO-ish weeks
(Monday-anchored `weekIndex`) meeting `frequency.target`.

## Phase 8 — delivered file map

Backend: `task.service.list` — added `due === "today"` window (validator already
allowed it). No other backend changes; `/api/tasks` CRUD + filters shipped in phase 7.

Frontend: `pages/Tasks.jsx`; `features/tasks/hooks.js` (`useTasks` — invalidates
`tasks`/`dashboard`/`board`/`project`/`projects`), `features/tasks/buckets.js`
(`groupByDue` / `groupByProject` / `groupByStatus`, `BUCKET_ORDER`). `/tasks` added to
`lib/nav.js`, `lib/commands.js` (NAV_ICONS + `create:task` enabled), `App.jsx` route.
Task edit/create modal reuses `features/projects/config` `taskFields`, splicing in a
Project `<select>` built from `useProjects().items`.

## Phase 7 — delivered file map

Backend: `models/{Task,Milestone}.js`; `services/{task,milestone}.service.js` +
`project.service` extended; `validators/{task,milestone}.validators.js`;
`controllers/{task,project}.controller.js`; `routes/task.routes.js` + `project.routes.js`;
`search/task.search.js`; `dashboard.service` tasks provider.

Frontend: `pages/{Projects,ProjectDetail}.jsx`; `features/projects/{hooks,config,Board}.js(x)`
(`Board` = `@dnd-kit` multi-column kanban); `create:project` command enabled; `/projects` +
`/projects/:id` routes.

Note: automated synthetic drag doesn't trigger `@dnd-kit` PointerSensor — the `/move`
endpoint is curl-verified and real mouse drag works; task edit-modal status change is the
tested path in-browser.

## Phase 6 — delivered file map

Backend models: `Profile`, `Skill`, `Experience`, `Education`, `Achievement`, `Project`.
Services: `portfolio.service` (profile + public assembler + 4 crud sub-resources), `project.service`.
Validators: `portfolio.validators`, `project.validators`. Controllers/routes: `portfolio`, `project`.
`search/` folder — `index.js` + `project.search.js` (required from `routes/index.js`).
`dashboard.service` `projects` provider now returns real data.

Frontend: `pages/{Portfolio,PublicPortfolio}.jsx`; `features/portfolio/{api,hooks,config.jsx,
DynamicForm,CollectionSection,ProfileSection}.jsx`; `features/projects/hooks.js`;
UI primitives `components/ui/{Textarea,Switch,Modal}.jsx`; `put()` added to `services/api.js`;
`/p/:handle` route (outside auth) + `/portfolio` real page in `App.jsx`.

Note: lucide-react dropped brand icons — no `Github` export; the **build** (not eslint)
catches bad icon names.

## Phase 5 — delivered file map

Backend models: `ActivityLog`, `Category`, `Notification`, `AnalyticsRollup`.
Services: rewrote `activity.service` + `notification.service`, new `category.service`.
Utils: `query.js`, `crud.js`. Validators: `common.validators.js`, `category.validators.js`.
Controllers + routes: `activity`, `notification`, `category` → `/api/{activity,notifications,categories}`.
Script: `scripts/seedDev.js` (`npm --prefix BE run seed:dev`).

Frontend: `pages/Activity.jsx`, `features/activity/{ActivityFeed,useActivity}`,
`features/notifications/{NotificationBell,useNotifications}`, `getList()` in `services/api.js`,
`Activity` added to `NAV` + `App.jsx` + command palette.

**How feature phases build on this:**
```js
// service
const base = crudService(Project, {
  searchFields: ["name", "description"],
  allowedFilters: { status: {}, priority: {} },
  activity: { create: "project.created", update: "project.updated" },
});
module.exports = { ...base, /* custom methods */ };
// controller
const ctrl = crudController(projectService, { key: "project" });
```

## Phase 4 — delivered file map

Backend: `services/search.service.js`, `validators/search.validators.js`,
`controllers/search.controller.js`, `routes/search.routes.js` → `/api/search`.
Feature phases register a searcher: `searchService.register("notes", fn)`.

Frontend: `lib/commands.js`, `context/CommandContext.jsx`,
`features/search/useGlobalSearch.js`, `hooks/useRecentPages.js`,
rewritten `components/CommandPalette.jsx`; `AppLayout` now hosts `CommandProvider`,
`Topbar` uses `useCommand()`.

Note: Ctrl+K on Windows Chrome is claimed by the browser (address-bar search);
⌘K works on macOS. The topbar search button always opens the palette.

## Phase 3 — delivered file map

Backend: `services/dashboard.service.js`, `validators/dashboard.validators.js`,
`controllers/dashboard.controller.js`, `routes/dashboard.routes.js` → `/api/dashboard`.

Frontend: `features/dashboard/{api,useDashboard,WidgetShell,widgetRegistry,DashboardGrid}.jsx`,
rewrote `pages/Dashboard.jsx`. New deps: `@dnd-kit/{core,sortable,utilities,modifiers}`.

Widget providers currently return `{ pending: true, ...emptyShape }`; each feature
phase (7 projects, 8 tasks, 9 habits, …) fills in its provider's data branch —
nothing else in the dashboard changes.

## Phase 2 — delivered file map

Backend (`BE/src/`): `models/Session.js`; `services/{token,mfa,auth,notification}.service.js`;
`validators/auth.validators.js`; `controllers/auth.controller.js`; `routes/auth.routes.js`;
`middleware/csrf.js`; `utils/crypto.js`; `scripts/createOwner.js`; wired into `routes/index.js`
and `app.js`. New deps: `otpauth`, `qrcode`.

Frontend (`FE/src/`): `pages/{ForgotPassword,ResetPassword}.jsx`; `routes/RedirectIfAuthed.jsx`;
rewrote `pages/Login.jsx` (password + 2FA step), `services/auth.service.js`,
`context/AuthContext.jsx` (`complete2fa`), `App.jsx`.

Owner account: seed with `OWNER_EMAIL` / `OWNER_PASSWORD` in `BE/.env`, then
`npm --prefix BE run create:owner`. `ALLOW_REGISTRATION=false` locks it to one account.

## Phase 1 — delivered file map

Backend (`BE/src/`): `config/env.js`, `config/db.js`, `config/index.js`,
`constants/index.js`, `utils/{ApiError,ApiResponse,asyncHandler,logger,sanitize}.js`,
`middleware/{errorHandler,notFound,rateLimiter,validate,auth,authorize}.js`,
`models/User.js`, `routes/{index,health.routes}.js`, `agents/{permissions,BaseAgent,registry}.js`,
`integrations/{BaseIntegration,registry}.js`, `services/activity.service.js`,
`app.js`, `server.js`, plus `BE/.env.example`, `BE/index.js` (thin entry).

Frontend (`FE/src/`): `lib/{cn,queryClient}.js`, `services/{api,auth.service}.js`,
`context/{ThemeContext,AuthContext}.jsx`, `routes/ProtectedRoute.jsx`,
`components/ui/{Button,Card,Input,Spinner}.jsx`, `components/{Sidebar,Topbar,CommandPalette}.jsx`,
`layouts/{AppLayout,AuthLayout}.jsx`, `hooks/{useTheme,useAuth,useHotkey}.js`,
`pages/*` (Login + one placeholder per sidebar section), `App.jsx`, `main.jsx`,
`index.css` (design tokens), plus `FE/.env.example`, Tailwind v4 via `@tailwindcss/vite`.
