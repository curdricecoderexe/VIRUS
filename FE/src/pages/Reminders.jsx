import { useMemo, useState } from 'react'
import { format, isToday } from 'date-fns'
import { Plus, BellRing, Clock, X, Check, Repeat, Trash2 } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { DynamicForm } from '../features/portfolio/DynamicForm'
import { cn } from '../lib/cn'
import { useReminders } from '../features/reminders/hooks'
import { PageHero } from '../components/motion/PageHero'
import { EmptyCard } from '../components/ui/EmptyCard'

const TYPES = ['ONE_TIME', 'RECURRING', 'DEADLINE', 'FOLLOW_UP', 'HABIT']
const FREQ = ['none', 'daily', 'weekly', 'monthly', 'yearly']
const typeLabel = (t) => t.replace('_', ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())

const FILTERS = [
  { id: 'active', label: 'Active' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'done', label: 'Done' },
]

const SNOOZE_OPTS = [
  { label: '10 min', minutes: 10 },
  { label: '1 hour', minutes: 60 },
  { label: '3 hours', minutes: 180 },
  { label: 'Tomorrow 9am', tomorrow: true },
]

const fields = [
  { name: 'title', label: 'Title', type: 'text', required: true, span: 2 },
  { name: 'dueAt', label: 'Due', type: 'datetime', required: true },
  {
    name: 'type',
    label: 'Type',
    type: 'select',
    default: 'ONE_TIME',
    options: TYPES.map((t) => ({ value: t, label: typeLabel(t) })),
  },
  {
    name: 'freq',
    label: 'Repeat',
    type: 'select',
    default: 'none',
    options: FREQ.map((f) => ({ value: f, label: f === 'none' ? 'Does not repeat' : f })),
  },
  { name: 'notes', label: 'Notes', type: 'textarea' },
]

export function Reminders() {
  const [filter, setFilter] = useState('active')
  const [modal, setModal] = useState(null)

  const query = useMemo(() => {
    if (filter === 'today') return { due: 'today' }
    if (filter === 'upcoming') return { due: 'upcoming' }
    if (filter === 'done') return { state: 'COMPLETED' }
    return {} // active: filter client-side
  }, [filter])

  const r = useReminders(query)
  const shown =
    filter === 'active'
      ? r.items.filter((x) => x.state === 'PENDING' || x.state === 'SNOOZED')
      : r.items

  const submit = async (data) => {
    const payload = {
      title: data.title,
      notes: data.notes,
      type: data.type,
      dueAt: data.dueAt,
      recurrence: { freq: data.freq || 'none' },
    }
    if (modal?.reminder) await r.update({ id: modal.reminder.id, data: payload })
    else await r.create(payload)
    setModal(null)
  }

  return (
    <div className="space-y-5">
      <PageHero
        page="reminders"
        eyebrow="Work"
        title="Gentle"
        accent="nudges"
        subtitle={<>Nudges that turn into notifications when they're due.</>}
        actions={
          <>
            <Button size="sm" onClick={() => setModal({ new: true })}>
            <Plus size={14} /> New reminder
            </Button>
          </>
        }
      />

      <div className="flex gap-1">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              'rounded-md px-2.5 py-1 text-[12px] font-medium',
              filter === f.id ? 'bg-accent-subtle text-ink' : 'text-muted hover:text-ink',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {r.isLoading ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : shown.length === 0 ? (
        <EmptyCard seed="reminders-0">
          <BellRing size={22} className="text-muted-soft" />
          <p className="text-[13px] text-muted">Nothing here.</p>
        </EmptyCard>
      ) : (
        <Card className="divide-y divide-hairline">
          {shown.map((rem) => (
            <ReminderRow
              key={rem.id}
              rem={rem}
              onComplete={() => r.complete(rem.id)}
              onSnooze={(opt) =>
                r.snooze({
                  id: rem.id,
                  minutes: opt.minutes,
                  until: opt.tomorrow ? tomorrow9am() : undefined,
                })
              }
              onCancel={() => r.cancel(rem.id)}
              onEdit={() => setModal({ reminder: rem })}
              onDelete={() => confirm('Delete this reminder?') && r.remove(rem.id)}
            />
          ))}
        </Card>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.reminder ? 'Edit reminder' : 'New reminder'} size="lg">
        {modal && (
          <DynamicForm
            fields={fields}
            initial={
              modal.reminder
                ? { ...modal.reminder, freq: modal.reminder.recurrence?.freq || 'none' }
                : {}
            }
            onSubmit={submit}
            onCancel={() => setModal(null)}
            busy={r.busy}
            submitLabel={modal.reminder ? 'Save' : 'Create'}
          />
        )}
      </Modal>
    </div>
  )
}

function tomorrow9am() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(9, 0, 0, 0)
  return d.toISOString()
}

function ReminderRow({ rem, onComplete, onSnooze, onCancel, onEdit, onDelete }) {
  const [snoozeOpen, setSnoozeOpen] = useState(false)
  const done = rem.state === 'COMPLETED' || rem.state === 'CANCELLED'
  const due = rem.state === 'SNOOZED' && rem.snoozedUntil ? new Date(rem.snoozedUntil) : new Date(rem.dueAt)
  const overdue = !done && due <= new Date()
  const recurs = rem.recurrence?.freq && rem.recurrence.freq !== 'none'

  return (
    <div className="flex items-center gap-3 px-3.5 py-2.5">
      <button
        onClick={onComplete}
        disabled={done}
        className={cn(
          'grid h-4 w-4 shrink-0 place-items-center rounded border',
          rem.state === 'COMPLETED' ? 'border-success bg-success text-white' : 'border-hairline-strong text-transparent hover:border-accent',
        )}
        aria-label="Complete"
      >
        <Check size={11} />
      </button>

      <button onClick={onEdit} className="min-w-0 flex-1 text-left">
        <div className={cn('truncate text-[13px]', done ? 'text-muted-soft line-through' : 'text-ink')}>
          {rem.title}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-soft">
          <span className={overdue ? 'text-danger' : ''}>
            {rem.state === 'SNOOZED' ? 'Snoozed → ' : ''}
            {format(due, isToday(due) ? "'today' HH:mm" : 'd MMM, HH:mm')}
          </span>
          {rem.type !== 'ONE_TIME' && <span className="rounded bg-surface-strong px-1 py-0.5">{typeLabel(rem.type)}</span>}
          {recurs && <span className="flex items-center gap-0.5"><Repeat size={9} />{rem.recurrence.freq}</span>}
        </div>
      </button>

      {!done && (
        <div className="relative shrink-0">
          <button onClick={() => setSnoozeOpen((v) => !v)} className="rounded p-1.5 text-muted-soft hover:text-ink" title="Snooze">
            <Clock size={13} />
          </button>
          {snoozeOpen && (
            <div className="absolute right-0 top-8 z-10 w-32 rounded-xl border border-hairline-strong bg-surface-strong/60 py-1 shadow-[var(--shadow)]">
              {SNOOZE_OPTS.map((o) => (
                <button
                  key={o.label}
                  onClick={() => { onSnooze(o); setSnoozeOpen(false) }}
                  className="block w-full px-2.5 py-1 text-left text-[12px] text-ink hover:bg-surface-hover"
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {!done && (
        <button onClick={onCancel} className="shrink-0 rounded p-1.5 text-muted-soft hover:text-ink" title="Cancel">
          <X size={13} />
        </button>
      )}
      <button onClick={onDelete} className="shrink-0 rounded p-1.5 text-muted-soft hover:text-danger" title="Delete">
        <Trash2 size={13} />
      </button>
    </div>
  )
}
