# PersonalOS — Database design

MongoDB + Mongoose 9. Every domain collection carries `user: ObjectId` (indexed)
and `{ timestamps: true }`. IDs are Mongo `ObjectId` unless noted.

## Entity-relationship overview

```mermaid
erDiagram
    USER ||--o| PROFILE : has
    USER ||--o{ PROJECT : owns
    USER ||--o{ HABIT : owns
    USER ||--o{ NOTE : owns
    USER ||--o{ FILE : owns
    USER ||--o{ BOOKMARK : owns
    USER ||--o{ CONTACT : owns
    USER ||--o{ INTERACTION : owns
    USER ||--o{ INCOME : owns
    USER ||--o{ EXPENSE : owns
    USER ||--o{ BUDGET : owns
    USER ||--o{ CALENDAREVENT : owns
    USER ||--o{ REMINDER : owns
    USER ||--o{ PROMPT : owns
    USER ||--o{ AGENT : configures
    USER ||--o{ INTEGRATION : connects
    USER ||--o{ ACTIVITYLOG : generates
    USER ||--o{ SESSION : has
    USER ||--o{ VAULTITEM : owns
    USER ||--o{ CATEGORY : defines

    PROJECT ||--o{ TASK : contains
    PROJECT ||--o{ MILESTONE : contains
    PROJECT ||--o{ ACTIVITYLOG : tracked-by
    PROJECT }o--o{ FILE : attaches
    PROJECT }o--o{ NOTE : links

    HABIT ||--o{ HABITENTRY : logs

    NOTE }o--o{ NOTE : backlinks
    NOTE }o--o{ BOOKMARK : links
    NOTE }o--o{ FILE : attaches

    PROMPT ||--o{ PROMPTVERSION : versions
    AGENT ||--o{ AGENTEXECUTION : runs
    INTERACTION }o--|| CONTACT : with
    INTERACTION }o--o| PROJECT : about
    CALENDAREVENT }o--o| PROJECT : about
    INCOME }o--|| CATEGORY : categorised
    EXPENSE }o--|| CATEGORY : categorised
    BUDGET }o--|| CATEGORY : for
```

## Models (28)

Legend: 🔒 = security-sensitive (encrypted, excluded from AI/logs).

### Identity & platform

**User** — `email`(uniq, idx), `passwordHash`, `role`(owner|admin|user), `name`,
`avatarUrl`, `mfa{ enabled, secret🔒, backupCodes🔒[] }`, `recovery{ tokenHash, expiresAt }`,
`preferences{ theme, timezone, weekStart, dashboardLayout[] }`, `aiSettings{ financeAccess:false }`,
`status`(active|disabled), `lastLoginAt`. Indexes: `email`.

**Session** — `user`(idx), `jti`(uniq), `family`, `userAgent`, `ip`, `expiresAt`(TTL idx), `revokedAt`.

**Profile** — one per user. `bio`, `headline`, `location`, `publicEmail`, `avatarUrl`,
`resumeFileId`→File, `socials[{ label, url }]`, `visibility{ email, location, socials, resume }` (per-field public flags).

**Portfolio sub-docs** (own collections, `user` + `visibility.public` idx):
- **Skill** — `name`, `category`, `level`(1–5), `years`, `projects[]`→Project, `public`.
- **Experience** — `company`, `role`, `startDate`, `endDate`, `current`, `description`, `technologies[]`, `public`.
- **Education** — `institution`, `degree`, `field`, `startDate`, `endDate`, `description`, `public`.
- **Achievement** — `title`, `description`, `date`, `fileId`→File, `url`, `public`.

**Category** — `user`(idx), `name`, `kind`(finance|bookmark|note|prompt|calendar|generic),
`color`, `icon`, `archived`. Compound uniq: `{ user, kind, name }`.

### Projects

**Project** — `user`(idx), `name`, `slug`, `description`, `status`(PLANNED|ACTIVE|ON_HOLD|COMPLETED|ARCHIVED),
`priority`(LOW|MEDIUM|HIGH|URGENT), `startDate`, `deadline`, `progress`(0–100, derived from tasks),
`technologies[]`, `repoUrl`, `deployUrl`, `notes`, `files[]`→File, `linkedNotes[]`→Note,
`featured`, `color`. Indexes: `{ user, status }`, `{ user, deadline }`, text on `name`,`description`.

**Task** — `user`(idx), `project`(idx, nullable = standalone task), `title`, `description`,
`status`(TODO|IN_PROGRESS|BLOCKED|DONE), `priority`, `dueDate`(idx), `estimatedMinutes`,
`actualMinutes`, `tags[]`, `order`(kanban rank), `completedAt`. Indexes: `{ user, status, dueDate }`, `{ project, status }`.

**Milestone** — `user`, `project`(idx), `title`, `description`, `dueDate`, `completedAt`, `order`.

### Consistency

**Habit** — `user`(idx), `name`, `type`(habit|learning), `category[]`(free-form tags), `icon`, `color`,
`frequency{ type: daily|weekly|monthly|yearly, target, days[] }` (`days` = weekday whitelist, weekly only),
`goalType`(check|count|minutes|topics), `active`, `archivedAt`,
`stats{ currentStreak, longestStreak, lastCompletedOn, totalCompletions }` (denormalised cache).

**HabitEntry** — `user`, `habit`(idx), `date`(YYYY-MM-DD string, idx), `value`(number),
`completed`(bool), `note`. Compound uniq: `{ habit, date }`. Index: `{ user, date }` (heatmap queries).

### Notes / knowledge

**Note** — `user`(idx), `title`, `body`(markdown), `folder`, `tags[]`(idx), `favorite`, `archived`,
`links[]`→Note (outgoing backlinks), `bookmarks[]`→Bookmark, `projects[]`→Project, `files[]`→File,
`embedding`(vector, later). Indexes: `{ user, archived }`, text on `title`,`body`, `{ user, tags }`.

### Files

**File** — `user`(idx), `name`, `originalName`, `mime`, `size`, `ext`,
`storage{ driver: local|s3|gcs, key, bucket }`, `folder`, `tags[]`, `checksum`,
`archived`, `linkedProjects[]`, `linkedNotes[]`, `previewKey`. Indexes: `{ user, folder }`, text on `name`.
Binary bytes are **never** stored in Mongo — only the storage pointer.

### Bookmarks

**Bookmark** — `user`(idx), `url`, `title`, `description`, `category`→Category, `tags[]`,
`favorite`, `notes`, `folder`, `archived`, `aiSummary{ text, generatedAt }`(on demand),
`favicon`, `siteName`. Indexes: `{ user, archived }`, text on `title`,`description`,`url`.

### Contacts & interactions

**Contact** — `user`(idx), `name`, `company`, `role`, `email`, `phone`, `linkedinUrl`,
`tags[]`, `notes`, `lastInteractionAt`. Text index on `name`,`company`.

**Interaction** — `user`(idx), `contact`(idx), `type`(CALL|MEETING|EMAIL|INTERVIEW|NETWORKING|OTHER),
`date`(idx), `purpose`, `notes`, `outcome`, `followUpDate`(idx), `project`→Project. Index `{ user, date }`.

### Finance

**Income** — `user`(idx), `amount`, `currency`, `source`, `category`→Category, `date`(idx),
`notes`, `recurringId`→RecurringTransaction.

**Expense** — `user`(idx), `amount`, `currency`, `merchant`, `category`(idx)→Category, `date`(idx),
`paymentMethod`, `notes`, `recurringId`.

**Budget** — `user`(idx), `category`→Category, `period`(monthly|weekly|yearly), `amount`,
`startDate`, `active`. Compound uniq: `{ user, category, period }`.

**RecurringTransaction** — `user`, `kind`(income|expense), `template{...}`, `rrule`,
`nextRunOn`(idx), `active`. Materialised by a scheduled job.

### Calendar

**CalendarEvent** — `user`(idx), `title`, `description`, `start`(idx), `end`, `allDay`,
`location`, `category`→Category, `project`→Project, `rrule`, `recurrenceParent`,
`reminders[{ minutesBefore, method }]`, `source`(local|google), `externalId`. Index `{ user, start }`.

### Reminders

**Reminder** — `user`(idx), `title`, `notes`, `type`(ONE_TIME|RECURRING|DEADLINE|FOLLOW_UP|HABIT),
`dueAt`(idx), `rrule`, `state`(PENDING|COMPLETED|SNOOZED|CANCELLED), `snoozedUntil`,
`channels[]`(inapp|email|browser|telegram|whatsapp), `relatedType`, `relatedId`, `completedAt`.
Index `{ user, state, dueAt }`.

### Prompt library

**Prompt** — `user`(idx), `title`, `body`, `category`→Category, `tags[]`, `variables[{ name, description, default }]`,
`model`, `currentVersion`, `rating`(1–5), `notes`, `favorite`, `archived`. Text index on `title`,`body`.

**PromptVersion** — `user`, `prompt`(idx), `version`(int), `body`, `changelog`, `createdBy`. Uniq `{ prompt, version }`.

### AI

**Agent** — `user`(idx), `key`(career|study|project|...), `enabled`, `displayName`,
`permissions[]` (subset of the permission enum), `config{ model, temperature, extraInstructions }`,
`lastRunAt`. Uniq `{ user, key }`.

**AgentExecution** — `user`(idx), `agent`(idx), `key`, `status`(running|succeeded|failed),
`input`(redacted), `output`(redacted), `toolsUsed[]`, `permissionsUsed[]`,
`tokens{ prompt, completion }`, `error`, `durationMs`, `startedAt`(idx).

### Integrations

**Integration** — `user`(idx), `provider`(gmail|gcal|github|linkedin), `status`(connected|expired|revoked),
`account{ email, username }`, `tokens🔒{ accessEnc, refreshEnc, iv, tag, expiresAt }`,
`scopes[]`, `lastSyncAt`, `syncCursor`. Uniq `{ user, provider }`.

### Security-sensitive

**VaultItem** 🔒 — `user`(idx), `name`, `website`, `username`, `category`→Category, `tags[]`,
`favorite`, `secret{ ciphertext, iv, tag }` (AES-256-GCM; key = scrypt(vault passphrase, per-user salt),
derived in-memory per unlock, never stored), `notesEnc{ ciphertext, iv, tag }`,
`strength`(0–4, computed client-side pre-encryption from metadata only), `lastRotatedAt`.
Excluded from: logs (pino redaction), global search, all AI agents (module not importable from `agents/`),
data export unless an explicit encrypted-export flag is set.

### Cross-cutting

**ActivityLog** — `user`(idx), `type`(project.created|task.completed|habit.completed|note.created|expense.added|...),
`entityType`, `entityId`, `title`, `meta{}`, `at`(idx). Index `{ user, at: -1 }`, `{ user, entityType }`.

**Notification** — `user`(idx), `title`, `body`, `channel`, `status`(queued|sent|failed|read),
`reminder`→Reminder, `sendAt`(idx), `sentAt`. Powers the pluggable notification layer.

**AnalyticsRollup** — `user`(idx), `metric`, `grain`(day|week|month|year), `bucket`(date, idx),
`value`, `breakdown{}`, `computedAt`. TTL/refresh managed by `analytics.service`.

## Indexing principles

- Compound `{ user, <most-selective filter>, <sort field> }` for every list endpoint.
- `text` indexes on user-facing searchable fields; global search merges per-model text hits.
- TTL index on `Session.expiresAt` and `AnalyticsRollup.computedAt`.
- `{ habit, date }` and `{ prompt, version }` unique compounds prevent duplicate logs/versions.
