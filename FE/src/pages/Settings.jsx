import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  User as UserIcon,
  Palette,
  Bell,
  Bot,
  ShieldCheck,
  Database,
  Check,
  Download,
  Upload,
  KeyRound,
  LogOut,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Switch } from '../components/ui/Switch'
import { Spinner } from '../components/ui/Spinner'
import { cn } from '../lib/cn'
import { useTheme } from '../hooks/useTheme'
import { useAuth } from '../hooks/useAuth'
import { authService } from '../services/auth.service'
import { useSettings, downloadExport, importArchive } from '../features/settings/hooks'
import { PageHero } from '../components/motion/PageHero'

const TABS = [
  { id: 'profile', label: 'Profile', icon: UserIcon },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'ai', label: 'AI', icon: Bot },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'data', label: 'Data', icon: Database },
]

export function Settings() {
  const s = useSettings()
  const { settings, isLoading, save, saving, savedSection } = s
  const [tab, setTab] = useState('profile')

  if (isLoading || !settings) {
    return <div className="grid place-items-center py-20"><Spinner /></div>
  }

  return (
    <div className="space-y-5">
      <PageHero page="settings" eyebrow="System" title="Make it" accent="yours" subtitle="Profile, security, appearance and your data." compact />

      <div className="flex flex-col gap-5 lg:flex-row">
        <nav className="flex gap-1 overflow-x-auto lg:w-44 lg:flex-col">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-[13px]',
                tab === t.id
                  ? 'bg-accent-subtle text-accent'
                  : 'text-muted hover:bg-surface-hover hover:text-ink',
              )}
            >
              <t.icon size={14} /> {t.label}
            </button>
          ))}
        </nav>

        <div className="min-w-0 flex-1">
          {tab === 'profile' && (
            <ProfileTab data={settings.profile} save={save} saving={saving} saved={savedSection === 'profile'} />
          )}
          {tab === 'appearance' && (
            <AppearanceTab data={settings.appearance} save={save} saving={saving} saved={savedSection === 'appearance'} />
          )}
          {tab === 'notifications' && (
            <NotificationsTab data={settings.notifications} save={save} saving={saving} saved={savedSection === 'notifications'} />
          )}
          {tab === 'ai' && (
            <AiTab
              data={settings.ai}
              save={save}
              saving={saving}
              saved={savedSection === 'ai'}
              testAi={s.testAi}
              testing={s.testing}
              testResult={s.testResult}
            />
          )}
          {tab === 'security' && <SecurityTab data={settings.security} />}
          {tab === 'data' && <DataTab vaultInitialized={settings.security.vaultInitialized} />}
        </div>
      </div>
    </div>
  )
}

function Saved({ show }) {
  if (!show) return null
  return (
    <span className="inline-flex items-center gap-1 text-[12px] text-success">
      <Check size={12} /> Saved
    </span>
  )
}

function Section({ title, desc, children, footer }) {
  return (
    <Card className="space-y-4 p-5">
      <div>
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {desc && <p className="mt-0.5 text-[13px] text-muted">{desc}</p>}
      </div>
      {children}
      {footer && <div className="flex items-center gap-3 pt-1">{footer}</div>}
    </Card>
  )
}

function ProfileTab({ data, save, saving, saved }) {
  const [form, setForm] = useState(data)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(data), [form, data])

  return (
    <Section
      title="Profile"
      desc="Your name and public portfolio handle."
      footer={
        <>
          <Button size="sm" disabled={!dirty} loading={saving} onClick={() => save('profile', form)}>
            Save changes
          </Button>
          <Saved show={saved && !dirty} />
        </>
      }
    >
      <Input label="Name" value={form.name} onChange={(e) => set('name', e.target.value)} />
      <Input label="Email" value={form.email} disabled hint="Contact support to change your email." />
      <Input
        label="Portfolio handle"
        value={form.handle}
        onChange={(e) => set('handle', e.target.value)}
        hint={form.handle ? `Public page: /p/${form.handle}` : '3–30 letters, digits or hyphens'}
      />
      <Input label="Avatar URL" value={form.avatarUrl} onChange={(e) => set('avatarUrl', e.target.value)} />
    </Section>
  )
}

function AppearanceTab({ data, save, saving, saved }) {
  const theme = useTheme()
  const [form, setForm] = useState(data)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(data), [form, data])

  return (
    <Section
      title="Appearance"
      desc="Theme applies instantly; timezone and week start affect calendars and analytics."
      footer={
        <>
          <Button size="sm" disabled={!dirty} loading={saving} onClick={() => save('appearance', form)}>
            Save changes
          </Button>
          <Saved show={saved && !dirty} />
        </>
      }
    >
      <div>
        <div className="mb-1.5 text-[13px] font-medium text-ink-soft">Theme</div>
        <div className="flex gap-2">
          {['dark', 'light', 'system'].map((t) => (
            <button
              key={t}
              onClick={() => {
                set('theme', t)
                theme.setPreference(t)
              }}
              className={cn(
                'rounded-md border px-3 py-1.5 text-[13px] capitalize',
                form.theme === t
                  ? 'border-accent bg-accent-subtle text-accent'
                  : 'border-hairline-strong text-muted hover:text-ink',
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <Input label="Timezone" value={form.timezone} onChange={(e) => set('timezone', e.target.value)} hint="IANA name, e.g. Asia/Kolkata" />
      <div>
        <div className="mb-1.5 text-[13px] font-medium text-ink-soft">Week starts on</div>
        <div className="flex gap-2">
          {[
            { v: 1, l: 'Monday' },
            { v: 0, l: 'Sunday' },
          ].map((o) => (
            <button
              key={o.v}
              onClick={() => set('weekStart', o.v)}
              className={cn(
                'rounded-md border px-3 py-1.5 text-[13px]',
                form.weekStart === o.v
                  ? 'border-accent bg-accent-subtle text-accent'
                  : 'border-hairline-strong text-muted hover:text-ink',
              )}
            >
              {o.l}
            </button>
          ))}
        </div>
      </div>
    </Section>
  )
}

function NotificationsTab({ data, save, saving, saved }) {
  const [form, setForm] = useState(data)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(data), [form, data])

  return (
    <Section
      title="Notifications"
      desc="Reminders and follow-ups are delivered through the channels you enable."
      footer={
        <>
          <Button size="sm" disabled={!dirty} loading={saving} onClick={() => save('notifications', form)}>
            Save changes
          </Button>
          <Saved show={saved && !dirty} />
        </>
      }
    >
      <Switch label="In-app" description="The bell menu in the top bar" checked={form.inapp} onChange={(v) => set('inapp', v)} />
      <Switch label="Email" description="Requires a configured mail provider" checked={form.email} onChange={(v) => set('email', v)} />
      <Switch label="Browser push" checked={form.browser} onChange={(v) => set('browser', v)} />
      <Input
        label="Reminder lead time (minutes)"
        type="number"
        value={form.remindersLeadMinutes}
        onChange={(e) => set('remindersLeadMinutes', Number(e.target.value))}
      />
    </Section>
  )
}

const PROVIDER_OPTIONS = [
  { value: '', label: 'Server default' },
  { value: 'anthropic', label: 'Anthropic (Claude)' },
  { value: 'openai', label: 'OpenAI' },
  { value: 'gemini', label: 'Google Gemini' },
]

function AiTab({ data, save, saving, saved, testAi, testing, testResult }) {
  const [form, setForm] = useState({
    financeAccess: data.financeAccess,
    provider: data.provider || '',
    model: data.model || '',
  })
  const [keyInput, setKeyInput] = useState('') // typed new key
  const [clearKey, setClearKey] = useState(false)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const dirty = useMemo(
    () =>
      form.financeAccess !== data.financeAccess ||
      form.provider !== (data.provider || '') ||
      form.model !== (data.model || '') ||
      keyInput.length > 0 ||
      clearKey,
    [form, data, keyInput, clearKey],
  )

  const onSave = () => {
    const payload = { ...form }
    if (keyInput) payload.apiKey = keyInput
    else if (clearKey) payload.apiKey = ''
    save('ai', payload).then(() => {
      setKeyInput('')
      setClearKey(false)
    })
  }

  const activeProvider = form.provider || data.effectiveProvider
  const modelPlaceholder = data.defaultModels?.[activeProvider] || ''

  return (
    <div className="space-y-4">
      <Section
        title="AI provider"
        desc="Powers the agents and the chat assistant. Your key is encrypted at rest and never sent to the browser."
        footer={
          <>
            <Button size="sm" disabled={!dirty} loading={saving} onClick={onSave}>
              Save changes
            </Button>
            <Saved show={saved && !dirty} />
          </>
        }
      >
        <div className={cn('rounded-md border px-3 py-2 text-[12px]', data.hasApiKey || data.envKeyPresent ? 'border-success/40 text-success' : 'border-warning/40 text-warning')}>
          {data.hasApiKey
            ? `Using ${data.providerLabel} · your key ${data.apiKeyHint}`
            : data.envKeyPresent
              ? `Using ${data.providerLabel} · key from server .env`
              : 'No key set — AI features return a placeholder. Add one below.'}
        </div>

        <div>
          <div className="mb-1.5 text-[13px] font-medium text-ink-soft">Provider</div>
          <div className="flex flex-wrap gap-2">
            {PROVIDER_OPTIONS.map((o) => (
              <button
                key={o.value}
                onClick={() => set('provider', o.value)}
                className={cn(
                  'rounded-md border px-3 py-1.5 text-[13px]',
                  form.provider === o.value
                    ? 'border-accent bg-accent-subtle text-accent'
                    : 'border-hairline-strong text-muted hover:text-ink',
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[13px] font-medium text-ink-soft">API key</span>
            {data.hasApiKey && !clearKey && (
              <button
                type="button"
                onClick={() => {
                  setClearKey(true)
                  setKeyInput('')
                }}
                className="text-[12px] text-danger hover:underline"
              >
                Remove key
              </button>
            )}
            {clearKey && (
              <button type="button" onClick={() => setClearKey(false)} className="text-[12px] text-muted hover:underline">
                Keep existing
              </button>
            )}
          </div>
          <input
            type="password"
            autoComplete="off"
            value={keyInput}
            onChange={(e) => {
              setKeyInput(e.target.value)
              setClearKey(false)
            }}
            placeholder={
              clearKey
                ? 'Will be removed on save'
                : data.hasApiKey
                  ? `•••••••• ${data.apiKeyHint} (leave blank to keep)`
                  : 'Paste your key'
            }
            className="h-10 w-full rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 font-mono text-[13px] text-ink outline-none focus-visible:border-accent"
          />
          <p className="mt-1 text-[12px] text-muted">
            {activeProvider === 'gemini' && 'Get a free key at aistudio.google.com'}
            {activeProvider === 'anthropic' && 'Key from console.anthropic.com'}
            {activeProvider === 'openai' && 'Key from platform.openai.com'}
          </p>
        </div>

        <Input
          label="Model"
          value={form.model}
          onChange={(e) => set('model', e.target.value)}
          hint={modelPlaceholder ? `Blank = ${modelPlaceholder}` : 'Blank = provider default'}
        />

        <div className="flex items-center gap-3">
          <Button size="sm" variant="secondary" loading={testing} onClick={() => testAi()} disabled={dirty}>
            Test connection
          </Button>
          {dirty && <span className="text-[12px] text-muted-soft">Save first, then test</span>}
          {!dirty && testResult && (
            <span className={cn('text-[12px]', testResult.ok ? 'text-success' : 'text-danger')}>
              {testResult.ok
                ? `✓ ${testResult.provider} · ${testResult.model || 'ok'}`
                : `✗ ${testResult.message}`}
            </span>
          )}
        </div>
      </Section>

      <Section title="Agent data access" desc="The password vault is never accessible, by any setting.">
        <Switch
          label="Allow finance data"
          description="Let agents that request it read your transactions and budgets"
          checked={form.financeAccess}
          onChange={(v) => set('financeAccess', v)}
        />
        <p className="text-[12px] text-muted">
          Per-agent permissions are configured on the{' '}
          <Link to="/agents" className="text-accent hover:underline">AI Agents</Link> page.
        </p>
      </Section>
    </div>
  )
}

function SecurityTab({ data }) {
  const { logout } = useAuth()
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => authService.listSessions() })
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' })
  const [pwState, setPwState] = useState(null) // null | 'saving' | 'done' | error string

  const changePw = async () => {
    setPwState('saving')
    try {
      await authService.changePassword(pw)
      setPwState('done')
      setPw({ currentPassword: '', newPassword: '' })
    } catch (e) {
      setPwState(e.message || 'Failed')
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="2FA" value={data.mfaEnabled ? 'On' : 'Off'} tone={data.mfaEnabled ? 'text-success' : 'text-warning'} />
        <Stat label="Sessions" value={data.activeSessions} />
        <Stat label="Vault" value={data.vaultInitialized ? 'Set up' : 'Not set'} />
        <Stat label="Password set" value={new Date(data.passwordUpdatedAt).toLocaleDateString()} />
      </div>

      <Section title="Change password" desc="Signs out every other session.">
        <Input
          label="Current password"
          type="password"
          value={pw.currentPassword}
          onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))}
        />
        <Input
          label="New password"
          type="password"
          value={pw.newPassword}
          onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))}
        />
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            loading={pwState === 'saving'}
            disabled={!pw.currentPassword || pw.newPassword.length < 8}
            onClick={changePw}
          >
            Update password
          </Button>
          {pwState === 'done' && <Saved show />}
          {pwState && !['saving', 'done'].includes(pwState) && (
            <span className="text-[12px] text-danger">{pwState}</span>
          )}
        </div>
      </Section>

      <Section title="Password vault" desc="Envelope-encrypted store, unreachable by search and AI.">
        <Link to="/vault">
          <Button size="sm" variant="secondary">
            <KeyRound size={13} /> Open vault
          </Button>
        </Link>
      </Section>

      <Section title="Active sessions" desc="Devices with a valid refresh token.">
        {sessions.isLoading ? (
          <Spinner />
        ) : (
          <ul className="space-y-1.5 text-[12px]">
            {(sessions.data?.sessions ?? []).map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2 border-b border-hairline pb-1.5">
                <span className="min-w-0 truncate text-ink-soft">
                  {s.current && <span className="text-success">● </span>}
                  {s.userAgent || 'Unknown device'} · {s.ip || '—'}
                </span>
                <span className="shrink-0 text-muted-soft">
                  {new Date(s.lastUsedAt || s.createdAt).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Button size="sm" variant="ghost" onClick={() => logout()}>
          <LogOut size={13} /> Sign out this device
        </Button>
      </Section>
    </div>
  )
}

function Stat({ label, value, tone = 'text-ink' }) {
  return (
    <Card className="p-3">
      <div className="text-[11px] uppercase tracking-wide text-muted-soft">{label}</div>
      <div className={cn('mt-0.5 text-[15px] font-semibold', tone)}>{value}</div>
    </Card>
  )
}

function DataTab({ vaultInitialized }) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  const run = async (fn) => {
    setBusy(true)
    setResult(null)
    try {
      await fn()
    } catch (e) {
      setResult({ error: e.message || 'Failed' })
    } finally {
      setBusy(false)
    }
  }

  const onImport = async (file) => {
    const text = await file.text()
    let archive
    try {
      archive = JSON.parse(text)
    } catch {
      setResult({ error: 'Not valid JSON' })
      return
    }
    await run(async () => {
      const r = await importArchive(archive)
      setResult({ imported: r.imported })
    })
  }

  return (
    <div className="space-y-4">
      <Section title="Export" desc="A full JSON archive of your account. Keep it somewhere safe.">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" loading={busy} onClick={() => run(() => downloadExport(false))}>
            <Download size={13} /> Export data
          </Button>
          {vaultInitialized && (
            <Button size="sm" variant="ghost" loading={busy} onClick={() => run(() => downloadExport(true))}>
              <Download size={13} /> Include encrypted vault
            </Button>
          )}
        </div>
        <p className="text-[12px] text-muted">
          The vault is excluded by default. The encrypted option includes ciphertext
          only — still useless without your passphrase.
        </p>
      </Section>

      <Section title="Import" desc="Adds content from an export archive. Never deletes; skips duplicates.">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-hairline-strong bg-surface-strong px-3 py-1.5 text-[13px] text-ink hover:bg-surface-hover">
          <Upload size={13} /> Choose archive…
          <input
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])}
          />
        </label>
        <p className="text-[12px] text-muted">
          Imports notes, bookmarks, prompts, tasks, contacts and categories.
        </p>
      </Section>

      {result?.error && <p className="text-[13px] text-danger">{result.error}</p>}
      {result?.imported && (
        <Card className="p-4 text-[12px] text-ink-soft">
          <div className="mb-1 font-semibold text-ink">Import complete</div>
          {Object.entries(result.imported).map(([k, v]) => (
            <div key={k}>
              {k}: {v.inserted} added, {v.skipped} skipped
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}
