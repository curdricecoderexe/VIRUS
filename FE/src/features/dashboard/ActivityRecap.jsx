import { useState } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts'
import { format, parseISO } from 'date-fns'
import {
  BookOpen,
  CalendarCheck,
  Check,
  Clapperboard,
  Clock,
  Flame,
  Gauge,
  ListChecks,
  MapPin,
  NotebookPen,
  Plane,
  SlidersHorizontal,
  Timer,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { CountUp } from '../../components/motion/CountUp'
import { Spinner } from '../../components/ui/Spinner'
import { useRecap } from '../life/hooks'
import { cn } from '../../lib/cn'

const PERIODS = [
  { key: 'day', label: 'Today', prev: 'yesterday' },
  { key: 'week', label: 'This week', prev: 'last week' },
  { key: 'month', label: 'This month', prev: 'last month' },
  { key: 'year', label: 'This year', prev: 'last year' },
]
const ICON = {
  showedUp: CalendarCheck,
  avgScore: Gauge,
  studyMinutes: Clock,
  focusSessions: Timer,
  tasksDone: ListChecks,
  habitCheckins: Flame,
  notesWritten: NotebookPen,
  booksFinished: BookOpen,
  watched: Clapperboard,
  placesVisited: MapPin,
  tripsTaken: Plane,
  saved: Wallet,
}
const TINT = {
  showedUp: '#338ced',
  avgScore: '#338ced',
  studyMinutes: '#338ced',
  focusSessions: '#338ced',
  tasksDone: '#e76624',
  habitCheckins: '#00a888',
  notesWritten: '#e24d8b',
  booksFinished: '#eb6263',
  watched: '#eb6263',
  placesVisited: '#eb6263',
  tripsTaken: '#eb6263',
  saved: '#9887ef',
}
const DEFAULT = ['showedUp', 'avgScore', 'studyMinutes', 'tasksDone', 'habitCheckins', 'notesWritten', 'booksFinished', 'placesVisited']
const KEY = 'pos.dash.recap.metrics'

function fmt(key, v) {
  if (key === 'studyMinutes') return v >= 60 ? `${Math.floor(v / 60)}h ${v % 60}m` : `${v}m`
  if (key === 'saved') return `₹${Math.round(v).toLocaleString('en-IN')}`
  return Math.round(v).toLocaleString('en-IN')
}

/** Daily / weekly / monthly / yearly recap with like-for-like comparisons. */
export function ActivityRecap() {
  const { data, isLoading, isError, refetch } = useRecap()
  const [period, setPeriod] = useState('week')
  const [editing, setEditing] = useState(false)
  const [chosen, setChosen] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || DEFAULT
    } catch {
      return DEFAULT
    }
  })
  const toggle = (k) =>
    setChosen((cur) => {
      const next = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        /* private mode */
      }
      return next
    })

  const P = data?.periods?.[period]
  const meta = PERIODS.find((p) => p.key === period)
  const metrics = (data?.metrics || []).filter((m) => chosen.includes(m.key))

  // The single biggest relative improvement, for the headline.
  const best = P
    ? metrics
        .map((m) => ({ m, cur: P.value[m.key] || 0, prev: P.previous[m.key] || 0 }))
        .filter((x) => x.cur > x.prev && x.m.key !== 'saved')
        // Prefer real growth over 0 → 1 blips, then the largest relative change.
        .sort((a, b) => (b.prev > 0) - (a.prev > 0) || (b.cur - b.prev) / Math.max(1, b.prev) - (a.cur - a.prev) / Math.max(1, a.prev))[0]
    : null

  return (
    <section className="widget-glass glass-panel relative overflow-hidden rounded-[22px] border border-hairline bg-surface p-4 sm:p-5" style={{ '--w-tint': '#338ced' }}>
      <span aria-hidden className="widget-edge" />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">Recap</p>
          <h2 className="font-display text-[22px] leading-tight text-ink sm:text-[24px]">
            {meta.label}, <em className="text-accent">at a glance</em>
          </h2>
          {P && (
            <p className="mt-0.5 text-[12px] text-muted">
              {P.from === P.to ? format(parseISO(P.from), 'EEEE d MMM') : `${format(parseISO(P.from), 'd MMM')} – ${format(parseISO(P.to), 'd MMM yyyy')}`} · compared with the same stretch of {meta.prev}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="no-scrollbar flex overflow-x-auto rounded-xl border border-hairline-strong bg-surface-strong/60 p-0.5" role="tablist" aria-label="Recap period">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                type="button"
                role="tab"
                aria-selected={period === p.key}
                onClick={() => setPeriod(p.key)}
                className={cn('shrink-0 rounded-lg px-2.5 py-1 text-[12.5px] transition-colors sm:px-3', period === p.key ? 'bg-accent text-accent-contrast shadow' : 'text-muted hover:text-ink')}
              >
                {{ day: 'Day', week: 'Week', month: 'Month', year: 'Year' }[p.key]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            aria-pressed={editing}
            title="Choose what the recap shows"
            className={cn('grid h-8 w-8 place-items-center rounded-xl border border-hairline-strong text-muted hover:text-ink', editing && 'border-accent text-accent')}
          >
            <SlidersHorizontal size={14} />
          </button>
        </div>
      </header>

      {editing && data && (
        <div className="mt-3 flex flex-wrap gap-1.5 rounded-2xl border border-hairline bg-surface-strong/40 p-2.5">
          {data.metrics.map((m) => {
            const on = chosen.includes(m.key)
            const I = ICON[m.key] || Check
            return (
              <button key={m.key} type="button" onClick={() => toggle(m.key)} aria-pressed={on} className={cn('flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] transition-colors', on ? 'border-accent bg-accent/15 text-ink' : 'border-hairline-strong text-muted hover:text-ink')}>
                <I size={12} /> {m.label}
              </button>
            )
          })}
        </div>
      )}

      {isLoading ? (
        <div className="grid place-items-center py-10">
          <Spinner />
        </div>
      ) : isError || !P ? (
        <p className="py-8 text-center text-[13px] text-muted">
          Couldn&apos;t load the recap.{' '}
          <button type="button" onClick={() => refetch()} className="text-accent underline">
            Retry
          </button>
        </p>
      ) : (
        <>
          {best && (
            <p className="mt-3 flex items-center gap-2 rounded-xl bg-[#0aac23]/10 px-3 py-2 text-[12.5px] text-ink-soft">
              <TrendingUp size={14} className="shrink-0 text-success" />
              Biggest jump: <b className="font-medium text-ink">{best.m.label.toLowerCase()}</b> — {fmt(best.m.key, best.cur)} vs {fmt(best.m.key, best.prev)} {meta.prev}.
            </p>
          )}
          <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_260px]">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
              {metrics.map((m) => {
                const cur = P.value[m.key] || 0
                const prev = P.previous[m.key] || 0
                const d = cur - prev
                const pct = prev ? Math.round((d / Math.abs(prev)) * 100) : null
                const I = ICON[m.key] || Check
                return (
                  <div key={m.key} className="rounded-2xl border border-hairline bg-surface-strong/40 px-3 py-2.5">
                    <p className="flex items-center gap-1.5 truncate text-[11px] font-medium uppercase tracking-[.08em] text-muted">
                      <I size={12} style={{ color: TINT[m.key] }} className="shrink-0" />
                      <span className="truncate">{m.label}</span>
                    </p>
                    <p className="mt-1 font-display text-[24px] leading-none text-ink tabular-nums">
                      <CountUp value={cur} format={(v) => fmt(m.key, v)} />
                    </p>
                    <p className={cn('mt-1 flex items-center gap-1 text-[11px]', d > 0 ? 'text-success' : d < 0 ? 'text-danger' : 'text-muted')}>
                      {d > 0 ? <TrendingUp size={11} /> : d < 0 ? <TrendingDown size={11} /> : null}
                      {d === 0 ? `same as ${meta.prev}` : pct !== null && Math.abs(pct) < 1000 ? `${d > 0 ? '+' : ''}${pct}% vs ${meta.prev}` : `${d > 0 ? '+' : ''}${fmt(m.key, d)} vs ${meta.prev}`}
                    </p>
                  </div>
                )
              })}
              {metrics.length === 0 && <p className="col-span-full py-6 text-center text-[12.5px] text-muted">Pick a few metrics with the sliders button.</p>}
            </div>
            <div className="rounded-2xl border border-hairline bg-surface-strong/40 p-3">
              <p className="text-[11px] font-medium uppercase tracking-[.08em] text-muted">Day score</p>
              <p className="font-display text-[26px] leading-none text-ink">
                {P.value.avgScore}
                <span className="text-[13px] text-muted">/100 avg</span>
              </p>
              {P.series.length > 1 ? (
                <div className="mt-2 h-24">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={P.series} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
                      <defs>
                        <linearGradient id="recap-fill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#338ced" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="#338ced" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <YAxis hide domain={[0, 100]} />
                      <Tooltip
                        cursor={{ stroke: 'var(--hairline-strong)' }}
                        content={({ active, payload }) =>
                          active && payload?.length ? (
                            <div className="rounded-lg border border-hairline-strong bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] px-2 py-1 text-[11.5px] text-ink shadow backdrop-blur">
                              {format(parseISO(payload[0].payload.date), 'EEE d MMM')} · <b>{payload[0].value}</b>
                            </div>
                          ) : null
                        }
                      />
                      <Area type="monotone" dataKey="score" stroke="#338ced" strokeWidth={2} fill="url(#recap-fill)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="mt-3 text-[12px] text-muted">Switch to week, month or year to see the trend.</p>
              )}
              <p className="mt-1 text-[11.5px] text-muted">
                Showed up {P.value.showedUp} of {P.series.length || 1} day{(P.series.length || 1) === 1 ? '' : 's'}
              </p>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
