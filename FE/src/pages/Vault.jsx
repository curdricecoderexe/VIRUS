import { useMemo, useState } from 'react'
import {
  Lock,
  LockOpen,
  Plus,
  Search,
  Copy,
  Check,
  Eye,
  EyeOff,
  Trash2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Textarea } from '../components/ui/Textarea'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { cn } from '../lib/cn'
import {
  useVault,
  revealItem,
  generatePassword,
  STRENGTH_LABELS,
  STRENGTH_TONES,
} from '../features/vault/hooks'
import { PageHero } from '../components/motion/PageHero'

function errText(err, fallback) {
  if (!err) return fallback
  return err.message || fallback
}

export function Vault() {
  const vault = useVault()
  const { status, statusLoading } = vault

  if (statusLoading) {
    return (
      <div className="grid place-items-center py-20">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHero
        page="vault"
        eyebrow="Encrypted"
        title="Your"
        accent="vault"
        subtitle="End-to-end encrypted. Not readable by search, AI agents, or the server logs."
        compact
      />

      {!status?.initialized && <SetupPanel vault={vault} />}
      {status?.initialized && !status?.unlocked && <UnlockPanel vault={vault} />}
      {status?.initialized && status?.unlocked && <UnlockedVault vault={vault} />}
    </div>
  )
}

// ── Setup ────────────────────────────────────────────────
function SetupPanel({ vault }) {
  const [pass, setPass] = useState('')
  const [confirm, setConfirm] = useState('')
  const mismatch = confirm.length > 0 && pass !== confirm
  const tooShort = pass.length > 0 && pass.length < 8

  return (
    <Card className="space-y-4 p-5">
      <div>
        <h2 className="text-[15px] font-semibold text-ink">Create your vault</h2>
        <p className="mt-1 text-[13px] text-muted">
          Pick a passphrase. It encrypts every entry and is never stored — if you
          lose it, the data is unrecoverable.
        </p>
      </div>
      <Input
        label="Vault passphrase"
        type="password"
        autoComplete="new-password"
        value={pass}
        onChange={(e) => setPass(e.target.value)}
        error={tooShort ? 'At least 8 characters' : undefined}
      />
      <Input
        label="Confirm passphrase"
        type="password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        error={mismatch ? 'Passphrases do not match' : undefined}
      />
      {vault.setupError && (
        <p className="text-[13px] text-danger">{errText(vault.setupError, 'Setup failed')}</p>
      )}
      <Button
        onClick={() => vault.setup(pass)}
        loading={vault.busy}
        disabled={pass.length < 8 || mismatch}
      >
        <ShieldCheck size={14} /> Create vault
      </Button>
    </Card>
  )
}

// ── Unlock ───────────────────────────────────────────────
function UnlockPanel({ vault }) {
  const [pass, setPass] = useState('')
  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center gap-2">
        <Lock size={15} className="text-muted" />
        <h2 className="text-[15px] font-semibold text-ink">Vault is locked</h2>
      </div>
      <p className="text-[13px] text-muted">
        {vault.status?.itemCount ?? 0}{' '}
        {vault.status?.itemCount === 1 ? 'entry' : 'entries'}. Enter your passphrase to
        unlock for 15 minutes.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          vault.unlock(pass).catch(() => {})
        }}
        className="space-y-3"
      >
        <Input
          label="Vault passphrase"
          type="password"
          autoComplete="current-password"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          error={vault.unlockError ? errText(vault.unlockError, 'Incorrect passphrase') : undefined}
        />
        <Button type="submit" loading={vault.busy} disabled={!pass}>
          <LockOpen size={14} /> Unlock
        </Button>
      </form>
    </Card>
  )
}

// ── Unlocked ─────────────────────────────────────────────
function UnlockedVault({ vault }) {
  const { items } = vault
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null) // item | 'new' | null
  const [viewing, setViewing] = useState(null)
  const [rotating, setRotating] = useState(false)

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return items
    return items.filter((i) =>
      [i.name, i.website, i.username].filter(Boolean).some((s) => s.toLowerCase().includes(term)),
    )
  }, [items, q])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-soft" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search vault"
            className="h-9 w-full rounded-xl border border-hairline-strong bg-surface-strong/60 pl-8 pr-3 text-[13px] text-ink outline-none focus-visible:border-accent"
          />
        </div>
        <Button size="sm" variant="secondary" onClick={() => setRotating(true)}>
          <RefreshCw size={13} /> Passphrase
        </Button>
        <Button size="sm" variant="secondary" onClick={() => vault.lock()}>
          <Lock size={13} /> Lock
        </Button>
        <Button size="sm" onClick={() => setEditing('new')}>
          <Plus size={13} /> Add
        </Button>
      </div>

      {vault.itemsLoading ? (
        <div className="py-10 text-center"><Spinner /></div>
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center text-[13px] text-muted">
          {items.length === 0 ? 'No entries yet. Add your first password.' : 'No matches.'}
        </Card>
      ) : (
        <Card className="divide-y divide-hairline">
          {filtered.map((it) => (
            <button
              key={it.id}
              onClick={() => setViewing(it)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-hover"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-surface-strong text-[13px] font-semibold uppercase text-muted">
                {it.name.slice(0, 2)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-ink">{it.name}</span>
                <span className="block truncate text-[12px] text-muted">
                  {it.username || it.website || '—'}
                </span>
              </span>
              <span className={cn('text-[11px]', STRENGTH_TONES[it.strength])}>
                {STRENGTH_LABELS[it.strength]}
              </span>
            </button>
          ))}
        </Card>
      )}

      {viewing && (
        <ItemView
          item={viewing}
          onClose={() => setViewing(null)}
          onEdit={() => {
            setEditing(viewing)
            setViewing(null)
          }}
          onDelete={async () => {
            await vault.remove(viewing.id)
            setViewing(null)
          }}
        />
      )}

      {editing && (
        <ItemEditor
          key={editing === 'new' ? 'new' : editing.id}
          item={editing === 'new' ? null : editing}
          vault={vault}
          onClose={() => setEditing(null)}
        />
      )}

      {rotating && <RotatePassphrase vault={vault} onClose={() => setRotating(false)} />}
    </div>
  )
}

function CopyButton({ value, label = 'Copy' }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        } catch {
          /* clipboard blocked */
        }
      }}
      className="inline-flex items-center gap-1 text-[12px] text-accent hover:underline"
    >
      {done ? <Check size={12} /> : <Copy size={12} />} {done ? 'Copied' : label}
    </button>
  )
}

function ItemView({ item, onClose, onEdit, onDelete }) {
  const [secret, setSecret] = useState(null)
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState(null)

  const load = async () => {
    setLoading(true)
    setErr(null)
    try {
      setSecret(await revealItem(item.id))
      setShow(true)
    } catch (e) {
      setErr(e.message || 'Could not decrypt')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={item.name}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onDelete}>
            <Trash2 size={13} /> Delete
          </Button>
          <Button variant="secondary" size="sm" onClick={onEdit}>
            Edit
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-[13px]">
        <Field label="Website" value={item.website} />
        <Field label="Username" value={item.username} copy={item.username} />

        <div>
          <div className="mb-1 text-[12px] font-medium text-muted">Password</div>
          {!secret ? (
            <Button size="sm" variant="secondary" onClick={load} loading={loading}>
              <Eye size={13} /> Reveal
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-xl border border-hairline-strong bg-surface-strong/60 px-2.5 py-1.5 font-mono text-[13px] text-ink">
                {show ? secret.password : '•'.repeat(Math.min(16, secret.password.length || 8))}
              </code>
              <button onClick={() => setShow((v) => !v)} className="text-muted hover:text-ink">
                {show ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
              <CopyButton value={secret.password} />
            </div>
          )}
          {err && <p className="mt-1 text-[12px] text-danger">{err}</p>}
        </div>

        {secret?.notes && (
          <div>
            <div className="mb-1 text-[12px] font-medium text-muted">Notes</div>
            <p className="whitespace-pre-wrap rounded-xl border border-hairline bg-surface-strong/50 p-2.5 text-[13px] text-ink-soft">
              {secret.notes}
            </p>
          </div>
        )}
      </div>
    </Modal>
  )
}

function Field({ label, value, copy }) {
  if (!value) return null
  return (
    <div>
      <div className="mb-0.5 text-[12px] font-medium text-muted">{label}</div>
      <div className="flex items-center gap-2">
        <span className="min-w-0 truncate text-ink">{value}</span>
        {copy && <CopyButton value={copy} />}
      </div>
    </div>
  )
}

function ItemEditor({ item, vault, onClose }) {
  const [form, setForm] = useState({
    name: item?.name || '',
    website: item?.website || '',
    username: item?.username || '',
    favorite: item?.favorite || false,
    password: '',
    notes: '',
    _touchedSecret: !item, // for new items, always send
  })
  const [existing, setExisting] = useState(null)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  // Lazily pull the current secret when editing so the field can be pre-filled.
  const loadExisting = async () => {
    if (existing || !item) return
    try {
      const s = await revealItem(item.id)
      setExisting(s)
      setForm((f) => ({ ...f, password: s.password, notes: s.notes }))
    } catch {
      /* leave blank */
    }
  }

  const gen = async () => {
    const { password } = await generatePassword({ length: 20 })
    setForm((f) => ({ ...f, password, _touchedSecret: true }))
  }

  const save = async () => {
    const payload = {
      name: form.name,
      website: form.website,
      username: form.username,
      favorite: form.favorite,
    }
    if (!item || form._touchedSecret) payload.password = form.password
    if (!item || form._touchedSecret) payload.notes = form.notes
    if (item) await vault.update({ id: item.id, data: payload })
    else await vault.create(payload)
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={item ? 'Edit entry' : 'New entry'}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={save} loading={vault.busy} disabled={!form.name.trim()}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Input label="Name" value={form.name} onChange={(e) => set('name', e.target.value)} />
        <Input label="Website" value={form.website} onChange={(e) => set('website', e.target.value)} />
        <Input
          label="Username / email"
          value={form.username}
          onChange={(e) => set('username', e.target.value)}
        />
        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[13px] font-medium text-ink-soft">Password</span>
            <button type="button" onClick={gen} className="text-[12px] text-accent hover:underline">
              Generate
            </button>
          </div>
          <input
            type="text"
            value={form.password}
            onFocus={loadExisting}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value, _touchedSecret: true }))}
            placeholder={item && !form._touchedSecret ? '•••••••• (unchanged)' : ''}
            className="h-10 w-full rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 font-mono text-[13px] text-ink outline-none focus-visible:border-accent"
          />
        </div>
        <Textarea
          label="Notes"
          rows={3}
          value={form.notes}
          onFocus={loadExisting}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value, _touchedSecret: true }))}
        />
      </div>
    </Modal>
  )
}

function RotatePassphrase({ vault, onClose }) {
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  return (
    <Modal
      open
      onClose={onClose}
      title="Change vault passphrase"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            loading={vault.busy}
            disabled={!cur || next.length < 8}
            onClick={async () => {
              await vault.changePassphrase({ currentPassphrase: cur, newPassphrase: next })
              onClose()
            }}
          >
            Change
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-[12px] text-muted">
          Entries are re-keyed instantly — the underlying encryption key is rewrapped,
          not re-encrypted.
        </p>
        <Input label="Current passphrase" type="password" value={cur} onChange={(e) => setCur(e.target.value)} />
        <Input
          label="New passphrase"
          type="password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          error={next.length > 0 && next.length < 8 ? 'At least 8 characters' : undefined}
        />
        {vault.passphraseError && (
          <p className="text-[12px] text-danger">{errText(vault.passphraseError, 'Failed')}</p>
        )}
      </div>
    </Modal>
  )
}
