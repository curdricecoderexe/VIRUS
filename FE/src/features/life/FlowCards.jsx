import { useState } from 'react'
import { Link } from 'react-router-dom'
import { format, parseISO, isToday as isTodayFn } from 'date-fns'
import { Check, ChevronLeft, ChevronRight, Flame, Plus, CalendarClock } from 'lucide-react'
import { Panel, Ring } from './Panel'
import { cn } from '../../lib/cn'

/* ── Week strip ────────────────────────────────────────── */

export function WeekStrip({ week = [], selected, onSelect, onShift }) {
  return (
    <div className="glass-panel flex items-center gap-1 rounded-[22px] border border-hairline bg-surface p-2">
      <button onClick={() => onShift(-7)} aria-label="Previous week" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-hover hover:text-ink">
        <ChevronLeft size={16} />
      </button>
      <div className="grid flex-1 grid-cols-7 gap-1">
        {week.map((d) => {
          const date = parseISO(d.date)
          const sel = d.date === selected
          const today = isTodayFn(date)
          const dots = Math.round((d.score || 0) / 20)
          return (
            <button
              key={d.date}
              onClick={() => onSelect(d.date)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-2xl py-2 transition-all',
                sel ? 'bg-accent-subtle' : 'hover:bg-surface-hover',
              )}
            >
              <span className="text-[10.5px] font-medium uppercase tracking-wider text-muted">{format(date, 'EEE')}</span>
              <span
                className={cn(
                  'grid h-9 w-9 place-items-center rounded-full font-display text-[16px] tabular-nums',
                  sel ? 'bg-accent text-accent-contrast' : 'text-ink',
                  today && !sel && 'ring-1 ring-accent',
                )}
              >
                {format(date, 'd')}
              </span>
              <span className="flex gap-[3px]">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i} className={cn('h-1 w-1 rounded-full', i < dots ? 'bg-accent' : 'bg-hairline-strong')} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <button onClick={() => onShift(7)} aria-label="Next week" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-hover hover:text-ink">
        <ChevronRight size={16} />
      </button>
    </div>
  )
}

/* ── Habit garden ──────────────────────────────────────── */

function Bloom({ open, color }) {
  return (
    <svg viewBox="0 0 40 56" className="h-14 w-10" aria-hidden>
      <path d="M20 56 Q 22 40 20 26" stroke="#5f9a63" strokeWidth="2.5" fill="none" />
      <path d="M20 44 Q 30 38 32 30 Q 24 32 20 40" fill="#7bb07f" />
      <g style={{ transformOrigin: '20px 22px', transform: `scale(${open ? 1 : 0.45})`, transition: 'transform .6s cubic-bezier(.2,.9,.3,1.4)' }}>
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <ellipse key={a} cx="20" cy="12" rx="5.5" ry="9" fill={open ? color : '#9aa79a'} opacity={open ? 0.92 : 0.6} transform={`rotate(${a} 20 22)`} />
        ))}
        <circle cx="20" cy="22" r="4.5" fill={open ? '#ffe08a' : '#b5bfa9'} />
      </g>
    </svg>
  )
}

const FILTERS = ['All', 'To do', 'Done']

export function HabitGarden({ habits = [], onToggle }) {
  const [filter, setFilter] = useState('All')
  const [popped, setPopped] = useState(null)
  const due = habits.filter((h) => h.dueToday)
  const done = due.filter((h) => h.doneToday).length
  const counts = { All: due.length, 'To do': due.length - done, Done: done }
  const shown = due.filter((h) => (filter === 'All' ? true : filter === 'Done' ? h.doneToday : !h.doneToday))

  const toggle = (h) => {
    onToggle({ id: h.id, done: !h.doneToday })
    if (!h.doneToday) {
      setPopped(h.id)
      setTimeout(() => setPopped((p) => (p === h.id ? null : p)), 1100)
    }
  }

  return (
    <Panel
      eyebrow="Habits"
      title={
        <span className="flex items-center gap-3">
          <Ring value={due.length ? done / due.length : 0} size={38} stroke={4}>
            <span className="text-[10px] font-semibold tabular-nums text-ink">{done}</span>
          </Ring>
          <span>
            {done}/{due.length} <span className="text-muted">in bloom</span>
          </span>
        </span>
      }
      action={
        <Link to="/consistency" className="grid h-8 w-8 place-items-center rounded-full bg-surface-strong text-muted hover:text-ink" aria-label="Manage habits">
          <Plus size={15} />
        </Link>
      }
    >
      <div className="mb-3 flex gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
              filter === f ? 'bg-ink text-bg' : 'bg-surface-strong text-muted hover:text-ink',
            )}
          >
            {f} <span className="opacity-60">{counts[f]}</span>
          </button>
        ))}
      </div>

      {due.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-hairline-strong p-6 text-center">
          <p className="font-display text-[16px] text-ink">Your garden is waiting.</p>
          <p className="mt-1 text-[12px] text-muted">Plant a habit and watch it bloom each day you show up.</p>
          <Link to="/consistency" className="mt-3 inline-flex items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 text-[12px] font-semibold text-accent-contrast">
            <Plus size={13} /> Add a habit
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {shown.map((h) => (
            <button
              key={h.id}
              onClick={() => toggle(h)}
              className="group relative flex min-h-[112px] flex-col justify-between overflow-hidden rounded-[18px] p-3 text-left transition-all hover:-translate-y-0.5"
              style={{
                background: `linear-gradient(160deg, color-mix(in srgb, ${h.color || '#4f8cff'} ${h.doneToday ? 34 : 16}%, var(--surface-strong)), color-mix(in srgb, ${h.color || '#4f8cff'} 6%, var(--surface)))`,
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    'grid h-7 w-7 place-items-center rounded-full border-2 transition-all',
                    h.doneToday ? 'border-transparent text-white' : 'border-hairline-strong bg-bg-elevated/40',
                  )}
                  style={h.doneToday ? { background: h.color || 'var(--accent)' } : undefined}
                >
                  {h.doneToday && <Check size={14} strokeWidth={3} className="animate-pop" />}
                </span>
                {h.currentStreak > 0 && (
                  <span className="flex items-center gap-0.5 text-[11px] font-medium text-ink-soft">
                    <Flame size={12} className="text-warning" /> {h.currentStreak}
                  </span>
                )}
              </div>
              <div className="pr-9">
                <p className="truncate font-display text-[15px] text-ink">{h.name}</p>
                <p className="text-[11px] text-muted">{h.doneToday ? 'Done' : 'To do'}</p>
              </div>
              <span className="absolute bottom-1 right-1">
                <Bloom open={h.doneToday} color={h.color || '#f7a1c4'} />
              </span>
              {popped === h.id && (
                <span className="animate-rise pointer-events-none absolute right-3 top-9 rounded-full bg-bg-elevated/80 px-2 py-0.5 text-[11px] font-semibold text-accent">
                  +10 XP
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </Panel>
  )
}

/* ── Rhythm: the forgiving week ────────────────────────── */

export function RhythmCard({ week = [], rhythm, year }) {
  const showed = rhythm?.showedUp ?? 0
  return (
    <section className="glass-panel relative h-full min-h-[230px] overflow-hidden rounded-[22px] border border-hairline">
      <svg viewBox="0 0 600 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="rh-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#25305e" />
            <stop offset="0.55" stopColor="#c77b8b" />
            <stop offset="1" stopColor="#f6c28b" />
          </linearGradient>
          <linearGradient id="rh-peak" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbe3cf" />
            <stop offset="1" stopColor="#8d6f86" />
          </linearGradient>
        </defs>
        <rect width="600" height="260" fill="url(#rh-sky)" />
        <path d="M0 260 L120 170 L190 200 L330 70 L420 160 L480 130 L600 210 L600 260 Z" fill="url(#rh-peak)" />
        <path d="M330 70 L360 100 L345 98 L330 112 L318 96 L304 100 Z" fill="#fff" opacity="0.95" />
        <path d="M0 260 L90 220 L200 240 L320 200 L460 236 L600 220 L600 260 Z" fill="#3c3552" opacity="0.85" />
        <g transform="translate(330 70)">
          <path d="M0 0 L0 -26" stroke="#fff" strokeWidth="2" />
          <path d="M0 -26 L16 -21 L0 -16 Z" fill="#ff7a59" style={{ animation: 'sway 2.5s ease-in-out infinite', transformOrigin: '0 -21px' }} />
        </g>
      </svg>
      <div className="relative flex h-full flex-col justify-between p-5 text-white">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[.14em] text-white/70">In it for {year}</p>
          <p className="font-display text-[30px] leading-tight">
            Day {showed} <span className="text-white/70">of 7</span>
          </p>
          <p className="mt-1 max-w-[260px] text-[12.5px] text-white/80">
            Miss a day and you stay put. You never slide back.
          </p>
        </div>
        <div className="mt-6 grid grid-cols-7 gap-1.5">
          {week.map((d) => {
            const hit = d.score >= (rhythm?.threshold ?? 40)
            const today = isTodayFn(parseISO(d.date))
            return (
              <div key={d.date} className="text-center">
                <div
                  className={cn(
                    'h-2 rounded-full transition-colors',
                    hit ? 'bg-white' : 'bg-white/25',
                    today && 'ring-2 ring-white/60 ring-offset-1 ring-offset-transparent',
                  )}
                />
                <span className="mt-1 block text-[10px] text-white/70">{format(parseISO(d.date), 'EEEEE')}</span>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ── Agenda: morning / afternoon / evening ─────────────── */

const BLOCKS = [
  { key: 'anytime', label: 'Anytime', test: () => false },
  { key: 'morning', label: 'Morning', from: 0, to: 12 },
  { key: 'afternoon', label: 'Afternoon', from: 12, to: 17 },
  { key: 'evening', label: 'Evening', from: 17, to: 24 },
]

function blockOf(date, allDay) {
  if (allDay) return 'anytime'
  const h = date.getHours()
  const m = date.getMinutes()
  if (h === 0 && m === 0) return 'anytime'
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'
}

export function AgendaCard({ agenda, isToday, onCompleteTask }) {
  const nowBlock = blockOf(new Date(), false)
  const items = [
    ...(agenda?.events || []).map((e) => ({
      id: `e-${e.id || e._id}-${e.start}`,
      kind: 'event',
      title: e.title,
      at: new Date(e.start),
      allDay: e.allDay,
    })),
    ...(agenda?.tasks || []).map((t) => ({
      id: `t-${t.id}`,
      taskId: t.id,
      kind: 'task',
      title: t.title,
      at: t.dueDate ? new Date(t.dueDate) : new Date(0),
      done: t.status === 'DONE',
      tag: t.tags?.[0] || t.priority?.toLowerCase(),
    })),
  ].sort((a, b) => a.at - b.at)

  const grouped = Object.fromEntries(BLOCKS.map((b) => [b.key, []]))
  for (const it of items) grouped[blockOf(it.at, it.allDay)].push(it)

  return (
    <Panel
      eyebrow="Plan"
      title={<>Your <em className="text-accent">day</em>, gently</>}
      action={
        <Link to="/tasks" className="rounded-full bg-surface-strong px-3 py-1 text-[12px] text-muted hover:text-ink">
          All tasks
        </Link>
      }
    >
      {!isToday ? (
        <p className="py-6 text-center text-[13px] text-muted">The plan shows for today. Past days keep their score and journal.</p>
      ) : items.length === 0 ? (
        <div className="py-6 text-center">
          <CalendarClock size={22} className="mx-auto text-muted-soft" />
          <p className="mt-2 text-[13px] text-muted">Nothing scheduled. Tasks due today and events appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {BLOCKS.filter((b) => grouped[b.key].length).map((b) => (
            <div key={b.key}>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="eyebrow">{b.label}</span>
                {b.key === nowBlock && (
                  <span className="rounded-full bg-accent px-2 py-[1px] text-[9.5px] font-bold uppercase tracking-wider text-accent-contrast">
                    Now
                  </span>
                )}
                <span className="h-px flex-1 bg-hairline" />
              </div>
              <ul className="space-y-1">
                {grouped[b.key].map((it) => (
                  <li key={it.id} className="flex items-center gap-3 rounded-xl px-1 py-1.5 hover:bg-surface-hover">
                    {it.kind === 'task' ? (
                      <button
                        onClick={() => onCompleteTask({ id: it.taskId, done: !it.done })}
                        aria-label={it.done ? 'Mark task not done' : 'Complete task'}
                        className={cn(
                          'grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition',
                          it.done ? 'border-accent bg-accent text-accent-contrast' : 'border-hairline-strong hover:border-accent',
                        )}
                      >
                        {it.done && <Check size={11} strokeWidth={3} />}
                      </button>
                    ) : (
                      <span className="h-5 w-5 shrink-0 rounded-md bg-gradient-to-br from-accent to-[color:var(--tint-2)] opacity-80" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className={cn('truncate text-[13.5px] text-ink', it.done && 'text-muted line-through')}>{it.title}</p>
                      <p className="text-[11px] uppercase tracking-wide text-muted-soft">
                        {b.key !== 'anytime' && `${format(it.at, 'h:mm a')} · `}
                        {it.kind === 'event' ? 'event' : it.tag || 'task'}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Panel>
  )
}
