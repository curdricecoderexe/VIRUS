import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { cn } from '../../lib/cn'
import {
  FREQ,
  FREQ_LABEL,
  EVENT_COLORS,
  REMINDER_OPTIONS,
  toLocalInput,
  toLocalDateInput,
  fromLocalInput,
} from './config'

const field = 'h-9 w-full rounded-xl border border-hairline-strong bg-surface-strong/60 px-2.5 text-sm text-ink outline-none focus-visible:border-accent'
const lbl = 'mb-1 block text-[12px] font-medium text-ink-soft'

/** initial: an occurrence object from the API, or { start, end } for a new event. */
export function EventForm({ initial = {}, onSubmit, onCancel, onDelete, busy }) {
  const isNew = !initial.id
  const now = new Date()
  const start0 = initial.start ? new Date(initial.start) : new Date(now.setMinutes(0, 0, 0))
  const end0 = initial.end ? new Date(initial.end) : new Date(start0.getTime() + 3600000)

  const [f, setF] = useState(() => ({
    title: initial.title || '',
    location: initial.location || '',
    allDay: !!initial.allDay,
    start: start0,
    end: end0,
    color: initial.color || EVENT_COLORS[0],
    freq: initial.recurrence?.freq || 'none',
    interval: initial.recurrence?.interval || 1,
    until: initial.recurrence?.until ? new Date(initial.recurrence.until) : null,
    reminder: String(initial.reminders?.[0]?.minutesBefore ?? ''),
    scope: 'all',
  }))
  const [err, setErr] = useState('')

  const set = (patch) => setF((p) => ({ ...p, ...patch }))
  const recurring = initial.recurring && !isNew

  const submit = (e) => {
    e.preventDefault()
    setErr('')
    if (!f.title.trim()) return setErr('Title is required')
    if (f.end < f.start) return setErr('End is before start')

    const payload = {
      title: f.title.trim(),
      location: f.location.trim(),
      allDay: f.allDay,
      start: f.start.toISOString(),
      end: f.end.toISOString(),
      color: f.color,
      recurrence:
        f.freq === 'none'
          ? { freq: 'none' }
          : { freq: f.freq, interval: Number(f.interval) || 1, until: f.until ? f.until.toISOString() : null },
      reminders: f.reminder === '' ? [] : [{ minutesBefore: Number(f.reminder), method: 'inapp' }],
    }
    if (recurring) payload.occurrenceStart = initial.occurrenceStart || initial.start
    onSubmit(payload, recurring ? f.scope : undefined)
  }

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <div>
        <label className={lbl}>Title</label>
        <input className={field} value={f.title} onChange={(e) => set({ title: e.target.value })} autoFocus />
      </div>

      <label className="flex items-center gap-2 text-[13px] text-ink-soft">
        <input type="checkbox" checked={f.allDay} onChange={(e) => set({ allDay: e.target.checked })} />
        All day
      </label>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={lbl}>Starts</label>
          <input
            type={f.allDay ? 'date' : 'datetime-local'}
            className={field}
            value={f.allDay ? toLocalDateInput(f.start) : toLocalInput(f.start)}
            onChange={(e) => {
              const s = fromLocalInput(e.target.value)
              set({ start: s, end: f.end < s ? new Date(s.getTime() + 3600000) : f.end })
            }}
          />
        </div>
        <div>
          <label className={lbl}>Ends</label>
          <input
            type={f.allDay ? 'date' : 'datetime-local'}
            className={field}
            value={f.allDay ? toLocalDateInput(f.end) : toLocalInput(f.end)}
            onChange={(e) => set({ end: fromLocalInput(e.target.value) })}
          />
        </div>
      </div>

      <div>
        <label className={lbl}>Location</label>
        <input className={field} value={f.location} onChange={(e) => set({ location: e.target.value })} />
      </div>

      <div>
        <label className={lbl}>Colour</label>
        <div className="flex gap-1.5">
          {EVENT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => set({ color: c })}
              className={cn('h-6 w-6 rounded-full border-2', f.color === c ? 'border-ink' : 'border-transparent')}
              style={{ background: c }}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={lbl}>Repeat</label>
          <select className={field} value={f.freq} onChange={(e) => set({ freq: e.target.value })}>
            {FREQ.map((v) => (
              <option key={v} value={v}>{FREQ_LABEL[v]}</option>
            ))}
          </select>
        </div>
        {f.freq !== 'none' && (
          <div>
            <label className={lbl}>Every</label>
            <input
              type="number"
              min="1"
              className={field}
              value={f.interval}
              onChange={(e) => set({ interval: e.target.value })}
            />
          </div>
        )}
      </div>
      {f.freq !== 'none' && (
        <div>
          <label className={lbl}>Until (optional)</label>
          <input
            type="date"
            className={field}
            value={f.until ? toLocalDateInput(f.until) : ''}
            onChange={(e) => set({ until: e.target.value ? fromLocalInput(e.target.value) : null })}
          />
        </div>
      )}

      <div>
        <label className={lbl}>Reminder</label>
        <select className={field} value={f.reminder} onChange={(e) => set({ reminder: e.target.value })}>
          {REMINDER_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {recurring && (
        <div>
          <label className={lbl}>Apply to</label>
          <select className={field} value={f.scope} onChange={(e) => set({ scope: e.target.value })}>
            <option value="all">All events in the series</option>
            <option value="this">This event only</option>
            <option value="future">This and following events</option>
          </select>
        </div>
      )}

      {err && <p className="text-[13px] text-danger">{err}</p>}

      <div className="flex items-center justify-between pt-1">
        {onDelete ? (
          <button type="button" onClick={onDelete} className="text-[12px] text-danger hover:underline">
            Delete
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          {onCancel && (
            <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" size="sm" loading={busy}>
            {isNew ? 'Create event' : 'Save'}
          </Button>
        </div>
      </div>
    </form>
  )
}
