import { useMemo, useState } from 'react'
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfDay,
  startOfMonth,
  endOfMonth,
  startOfWeek,
} from 'date-fns'
import { ChevronLeft, ChevronRight, Plus, CalendarDays } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { cn } from '../lib/cn'
import { useEvents, useAgenda, useEventMutations } from '../features/calendar/hooks'
import { EventForm } from '../features/calendar/EventForm'
import { VIEWS } from '../features/calendar/config'
import { PageHero } from '../components/motion/PageHero'
import { EmptyCard } from '../components/ui/EmptyCard'

const HOUR_PX = 44

export function Calendar() {
  const [view, setView] = useState('month')
  const [cursor, setCursor] = useState(() => startOfDay(new Date()))
  const [modal, setModal] = useState(null) // { event } | { start, end } | null

  const range = useMemo(() => rangeFor(view, cursor), [view, cursor])
  const { data: events = [], isLoading } = useEvents(range.from, range.to)
  const m = useEventMutations()

  const move = (dir) => {
    if (view === 'month') setCursor((c) => addMonths(c, dir))
    else if (view === 'week') setCursor((c) => addWeeks(c, dir))
    else setCursor((c) => addDays(c, dir))
  }

  const submit = async (payload, scope) => {
    if (modal?.event) await m.update({ id: modal.event.id, data: payload, scope })
    else await m.create(payload)
    setModal(null)
  }
  const doDelete = async () => {
    const ev = modal.event
    let scope
    if (ev.recurring) {
      scope = prompt('Delete "all", "this", or "future"?', 'this')
      if (!scope) return
    }
    await m.remove({ id: ev.id, scope, occurrenceStart: ev.occurrenceStart || ev.start })
    setModal(null)
  }

  return (
    <div className="space-y-4">
      <PageHero page="calendar" eyebrow="Work" title="Time, held" accent="gently" subtitle="Events, recurring plans and everything on your days." compact />
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-hairline bg-surface px-4 py-3" data-no-reveal>
        <div className="flex items-center gap-2">
          <h2 className="font-display text-[22px] text-ink">{titleFor(view, cursor)}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-md border border-hairline-strong">
            <button onClick={() => move(-1)} className="px-2 py-1.5 text-muted hover:text-ink" aria-label="Previous">
              <ChevronLeft size={15} />
            </button>
            <button
              onClick={() => setCursor(startOfDay(new Date()))}
              className="border-x border-hairline-strong px-2.5 py-1 text-[12px] text-muted hover:text-ink"
            >
              Today
            </button>
            <button onClick={() => move(1)} className="px-2 py-1.5 text-muted hover:text-ink" aria-label="Next">
              <ChevronRight size={15} />
            </button>
          </div>
          <div className="flex rounded-md border border-hairline-strong p-0.5">
            {VIEWS.map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={cn(
                  'rounded px-2.5 py-1 text-[12px] capitalize',
                  view === v ? 'bg-surface-strong text-ink' : 'text-muted hover:text-ink',
                )}
              >
                {v}
              </button>
            ))}
          </div>
          <Button size="sm" onClick={() => setModal({ start: defaultStart(cursor), end: null })}>
            <Plus size={14} /> Event
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-20"><Spinner /></div>
      ) : view === 'month' ? (
        <MonthGrid cursor={cursor} events={events} onDay={(d) => setModal({ start: at(d, 9), end: null })} onEvent={(e) => setModal({ event: e })} />
      ) : view === 'agenda' ? (
        <AgendaView onEvent={(e) => setModal({ event: e })} />
      ) : (
        <TimeGrid
          days={view === 'day' ? [cursor] : weekDays(cursor)}
          events={events}
          onSlot={(d) => setModal({ start: d, end: new Date(d.getTime() + 3600000) })}
          onEvent={(e) => setModal({ event: e })}
        />
      )}

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal?.event ? 'Edit event' : 'New event'}
        size="lg"
      >
        {modal && (
          <EventForm
            initial={modal.event || { start: modal.start, end: modal.end }}
            onSubmit={submit}
            onCancel={() => setModal(null)}
            onDelete={modal.event ? doDelete : undefined}
            busy={m.busy}
          />
        )}
      </Modal>
    </div>
  )
}

// ── helpers ──────────────────────────────────────────────
const at = (d, h) => { const x = new Date(d); x.setHours(h, 0, 0, 0); return x }
const defaultStart = (d) => at(isToday(d) ? new Date() : d, 9)
const weekDays = (c) => eachDayOfInterval({ start: startOfWeek(c, { weekStartsOn: 0 }), end: endOfWeek(c, { weekStartsOn: 0 }) })

function rangeFor(view, cursor) {
  if (view === 'month') {
    return {
      from: startOfWeek(startOfMonth(cursor), { weekStartsOn: 0 }),
      to: endOfWeek(endOfMonth(cursor), { weekStartsOn: 0 }),
    }
  }
  if (view === 'agenda') return { from: new Date(), to: addDays(new Date(), 60) }
  const days = view === 'day' ? [cursor] : weekDays(cursor)
  return { from: startOfDay(days[0]), to: addDays(startOfDay(days[days.length - 1]), 1) }
}

function titleFor(view, cursor) {
  if (view === 'month') return format(cursor, 'MMMM yyyy')
  if (view === 'day') return format(cursor, 'EEEE, d MMM yyyy')
  if (view === 'agenda') return 'Agenda'
  const [a, b] = [weekDays(cursor)[0], weekDays(cursor)[6]]
  return `${format(a, 'd MMM')} – ${format(b, 'd MMM yyyy')}`
}

function eventsOnDay(events, day) {
  return events
    .filter((e) => {
      const s = new Date(e.start)
      const en = new Date(e.end)
      return s < addDays(startOfDay(day), 1) && en > startOfDay(day)
    })
    .sort((a, b) => new Date(a.start) - new Date(b.start))
}

// ── Month ────────────────────────────────────────────────
function MonthGrid({ cursor, events, onDay, onEvent }) {
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(cursor), { weekStartsOn: 0 }),
    end: endOfWeek(endOfMonth(cursor), { weekStartsOn: 0 }),
  })
  return (
    <Card className="overflow-hidden p-0">
      <div className="grid grid-cols-7 border-b border-hairline text-[11px] font-semibold uppercase tracking-wide text-muted-soft">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="px-2 py-1.5 text-center">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const dayEvents = eventsOnDay(events, day)
          return (
            <button
              key={day.toISOString()}
              onClick={() => onDay(day)}
              className={cn(
                'min-h-[104px] border-b border-r border-hairline p-1.5 text-left align-top hover:bg-surface-hover',
                !isSameMonth(day, cursor) && 'bg-surface-strong/40',
              )}
            >
              <div
                className={cn(
                  'mb-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-[12px]',
                  isToday(day) ? 'bg-accent text-accent-contrast' : 'text-muted',
                  !isSameMonth(day, cursor) && !isToday(day) && 'text-muted-soft',
                )}
              >
                {format(day, 'd')}
              </div>
              <div className="space-y-0.5">
                {dayEvents.slice(0, 3).map((e, i) => (
                  <div
                    key={`${e.id}-${i}`}
                    role="button"
                    tabIndex={0}
                    onClick={(ev) => { ev.stopPropagation(); onEvent(e) }}
                    onKeyDown={(ev) => ev.key === 'Enter' && (ev.stopPropagation(), onEvent(e))}
                    className="flex items-center gap-1 truncate rounded px-1 py-0.5 text-[11px] text-ink hover:brightness-110"
                    style={{ background: `color-mix(in srgb, ${e.color} 22%, transparent)` }}
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: e.color }} />
                    {!e.allDay && <span className="text-muted-soft">{format(new Date(e.start), 'HH:mm')}</span>}
                    <span className="truncate">{e.title}</span>
                  </div>
                ))}
                {dayEvents.length > 3 && (
                  <div className="px-1 text-[10px] text-muted-soft">+{dayEvents.length - 3} more</div>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </Card>
  )
}

// ── Week / Day (time grid) ───────────────────────────────
function assignLanes(items) {
  const sorted = [...items].sort((a, b) => new Date(a.start) - new Date(b.start))
  const laneEnds = []
  return sorted.map((e) => {
    const s = new Date(e.start).getTime()
    const en = new Date(e.end).getTime()
    let lane = laneEnds.findIndex((end) => end <= s)
    if (lane === -1) { lane = laneEnds.length; laneEnds.push(en) }
    else laneEnds[lane] = en
    return { e, lane, lanes: 0 }
  }).map((x, _i, arr) => ({ ...x, lanes: Math.max(...arr.map((y) => y.lane)) + 1 }))
}

function TimeGrid({ days, events, onSlot, onEvent }) {
  const hours = Array.from({ length: 24 }, (_, h) => h)
  return (
    <Card className="overflow-hidden p-0">
      <div className="grid" style={{ gridTemplateColumns: `48px repeat(${days.length}, 1fr)` }}>
        <div className="border-b border-hairline" />
        {days.map((d) => (
          <div key={d.toISOString()} className="border-b border-l border-hairline px-2 py-1.5 text-center">
            <div className="text-[11px] uppercase text-muted-soft">{format(d, 'EEE')}</div>
            <div className={cn('text-[14px] font-medium', isToday(d) ? 'text-accent' : 'text-ink')}>{format(d, 'd')}</div>
          </div>
        ))}
      </div>
      <div className="max-h-[62vh] overflow-y-auto">
        <div className="grid" style={{ gridTemplateColumns: `48px repeat(${days.length}, 1fr)` }}>
          <div>
            {hours.map((h) => (
              <div key={h} className="relative border-b border-hairline text-right" style={{ height: HOUR_PX }}>
                <span className="absolute -top-1.5 right-1 text-[10px] text-muted-soft">
                  {h === 0 ? '' : format(new Date().setHours(h, 0), 'HH:00')}
                </span>
              </div>
            ))}
          </div>
          {days.map((day) => {
            const timed = eventsOnDay(events, day).filter((e) => !e.allDay)
            const laid = assignLanes(timed)
            return (
              <div key={day.toISOString()} className="relative border-l border-hairline" style={{ height: 24 * HOUR_PX }}>
                {hours.map((h) => (
                  <div
                    key={h}
                    onClick={() => onSlot(at(day, h))}
                    className="border-b border-hairline hover:bg-surface-hover"
                    style={{ height: HOUR_PX }}
                  />
                ))}
                {laid.map(({ e, lane, lanes }, i) => {
                  const s = new Date(e.start)
                  const en = new Date(e.end)
                  const top = (s.getHours() + s.getMinutes() / 60) * HOUR_PX
                  const height = Math.max(16, ((en - s) / 3600000) * HOUR_PX - 2)
                  return (
                    <div
                      key={`${e.id}-${i}`}
                      onClick={() => onEvent(e)}
                      className="absolute cursor-pointer overflow-hidden rounded px-1 py-0.5 text-[11px] text-ink"
                      style={{
                        top,
                        height,
                        left: `${(lane / lanes) * 100}%`,
                        width: `${(1 / lanes) * 100}%`,
                        background: `color-mix(in srgb, ${e.color} 28%, var(--surface))`,
                        borderLeft: `2px solid ${e.color}`,
                      }}
                    >
                      <div className="truncate font-medium">{e.title}</div>
                      <div className="text-muted-soft">{format(s, 'HH:mm')}</div>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </Card>
  )
}

// ── Agenda ───────────────────────────────────────────────
function AgendaView({ onEvent }) {
  const { data: items = [], isLoading } = useAgenda(60)
  if (isLoading) return <div className="grid place-items-center py-16"><Spinner /></div>
  if (!items.length) {
    return (
      <EmptyCard seed="calendar-0">
        <CalendarDays size={22} className="text-muted-soft" />
        <p className="text-[13px] text-muted">Nothing coming up in the next 60 days.</p>
      </EmptyCard>
    )
  }
  const groups = []
  for (const e of items) {
    const key = format(new Date(e.start), 'yyyy-MM-dd')
    let g = groups.find((x) => x.key === key)
    if (!g) { g = { key, date: new Date(e.start), items: [] }; groups.push(g) }
    g.items.push(e)
  }
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div key={g.key} className="flex gap-4">
          <div className="w-16 shrink-0 pt-1 text-right">
            <div className={cn('text-lg font-semibold', isSameDay(g.date, new Date()) ? 'text-accent' : 'text-ink')}>
              {format(g.date, 'd')}
            </div>
            <div className="text-[11px] uppercase text-muted-soft">{format(g.date, 'EEE MMM')}</div>
          </div>
          <Card className="flex-1 divide-y divide-hairline">
            {g.items.map((e, i) => (
              <button
                key={`${e.id}-${i}`}
                onClick={() => onEvent(e)}
                className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-surface-hover"
              >
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: e.color }} />
                <span className="w-20 shrink-0 text-[12px] text-muted-soft">
                  {e.allDay ? 'All day' : format(new Date(e.start), 'HH:mm')}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{e.title}</span>
                {e.location && <span className="hidden truncate text-[11px] text-muted-soft sm:block">{e.location}</span>}
              </button>
            ))}
          </Card>
        </div>
      ))}
    </div>
  )
}
