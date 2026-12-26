import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  parseISO,
  startOfMonth,
  isToday as isTodayFn,
} from 'date-fns'
import { ArrowRight, Check, ChevronLeft, ChevronRight, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { Panel, Ring } from './Panel'
import { AREAS, AREA_BY_KEY, MOOD_EMOJI, MOOD_COLORS, heatLevel } from './constants'
import { useLifeDays, ymd } from './hooks'
import { ImageUpload } from '../../components/ui/ImageUpload'
import { Button } from '../../components/ui/Button'
import { cn } from '../../lib/cn'
import { CountUp } from '../../components/motion/CountUp'
import { GalleryPicker } from './GalleryPicker'

/* ── Vision ────────────────────────────────────────────── */

function Highlighted({ text, word }) {
  if (!word) return text
  const i = text.toLowerCase().indexOf(word.toLowerCase())
  if (i < 0) return text
  return (
    <>
      {text.slice(0, i)}
      <em className="text-accent">{text.slice(i, i + word.length)}</em>
      {text.slice(i + word.length)}
    </>
  )
}

export function VisionCard({ profile, onSave, chips }) {
  const [editing, setEditing] = useState(false)
  const [vision, setVision] = useState(profile?.vision || '')
  const [word, setWord] = useState(profile?.visionHighlight || '')

  return (
    <section className="glass-panel relative h-full overflow-hidden rounded-[26px] border border-hairline bg-surface p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-accent opacity-[.12] blur-3xl" />
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Project you · Vision</p>
            <p className="font-display text-[14px] italic text-muted">You are your greatest project</p>
          </div>
          {!editing && (
            <button onClick={() => setEditing(true)} aria-label="Edit vision" className="grid h-8 w-8 place-items-center rounded-full bg-surface-strong text-muted hover:text-ink">
              <Pencil size={13} />
            </button>
          )}
        </div>

        {editing ? (
          <div className="mt-4 space-y-2">
            <textarea
              value={vision}
              onChange={(e) => setVision(e.target.value)}
              maxLength={300}
              rows={2}
              className="w-full resize-none rounded-2xl border border-hairline-strong bg-surface-strong/60 px-4 py-3 font-display text-[22px] leading-snug text-ink outline-none focus:border-accent"
            />
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={word}
                onChange={(e) => setWord(e.target.value)}
                maxLength={40}
                placeholder="Word to highlight"
                className="h-9 rounded-full border border-hairline-strong bg-surface-strong/60 px-3.5 text-[13px] text-ink outline-none focus:border-accent"
              />
              <Button
                size="sm"
                onClick={async () => {
                  await onSave({ vision: vision.trim(), visionHighlight: word.trim() })
                  setEditing(false)
                }}
              >
                <Check size={13} /> Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-5 max-w-[640px] font-display text-[30px] leading-[1.15] text-ink sm:text-[38px]">
            <Highlighted text={profile?.vision || ''} word={profile?.visionHighlight} />
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2">
          {chips.map((c) => {
            const El = c.to.startsWith('#') ? 'a' : Link
            const nav = c.to.startsWith('#') ? { href: c.to } : { to: c.to }
            return (
              <El
                key={c.label}
                {...nav}
                className="group flex items-center gap-3 rounded-full border border-hairline-strong bg-surface-strong/40 px-4 py-2.5 text-[12.5px] text-ink-soft transition-colors hover:border-accent hover:text-ink"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                <span className="flex-1 font-medium tracking-wide">{c.label}</span>
                <ArrowRight size={14} className="text-muted transition-transform group-hover:translate-x-0.5" />
              </El>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ── Year in weeks ─────────────────────────────────────── */

export function YearProgress({ year, daysLeft }) {
  const now = new Date()
  const start = new Date(year, 0, 1)
  const isThisYear = now.getFullYear() === year
  const weekNow = isThisYear ? Math.floor((now - start) / (7 * 864e5)) : year < now.getFullYear() ? 52 : -1
  const pct = isThisYear ? Math.round(((365 - daysLeft) / 365) * 100) : year < now.getFullYear() ? 100 : 0

  return (
    <Panel
      eyebrow={`${year} in weeks`}
      title={
        <>
          {daysLeft} <span className="text-muted">days left</span>
        </>
      }
      action={<span className="font-display text-[22px] text-accent tabular-nums">{pct}%</span>}
    >
      <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1.5">
        {Array.from({ length: 52 }, (_, i) => (
          <span
            key={i}
            title={`Week ${i + 1}`}
            className={cn(
              'aspect-square rounded-[4px] transition-colors',
              i < weekNow ? 'bg-accent/80' : i === weekNow ? 'animate-pulse bg-accent ring-2 ring-accent/40' : 'bg-surface-strong',
            )}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-[11.5px] text-muted">
        <span>{Math.max(0, 52 - weekNow - 1)} weeks left</span>
        <span>Make them gentle.</span>
      </div>
    </Panel>
  )
}

/* ── Year in numbers ───────────────────────────────────── */

const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)

export function YearNumbers({ year, numbers }) {
  const n = numbers || {}
  const tiles = [
    { v: n.tasksDone, l: 'tasks done', to: '/tasks' },
    { v: n.habitCheckins, l: 'habit check-ins', to: '/consistency' },
    { v: n.focusHours, l: 'hours of focus', to: '/study?tab=Analytics' },
    { v: n.focusSessions, l: 'focus sessions', to: '/study?tab=History' },
    { v: n.notesWritten, l: 'notes written', to: '/notes' },
    { v: n.daysLogged, l: 'days checked in', to: '/today' },
    { v: n.avgMood ? `${MOOD_EMOJI[Math.round(n.avgMood)]} ${n.avgMood}` : '—', l: 'average mood', to: '/today' },
    { v: n.goodDays, l: 'good days (70+)', to: '/today' },
    { v: n.saved || 0, fmt: inr, l: 'saved', to: '/finance' },
  ]
  return (
    <Panel eyebrow="Life wrapped" title={<>{year} in <em className="text-accent">numbers</em></>}>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-9">
        {tiles.map((t, i) => (
          <Link
            key={t.l}
            to={t.to}
            style={{ animationDelay: `${i * 40}ms` }}
            className="animate-rise rounded-2xl border border-hairline bg-gradient-to-b from-surface-strong/70 to-surface-strong/20 px-3.5 py-3 transition-all hover:-translate-y-0.5 hover:border-hairline-strong"
          >
            <p className="truncate font-display text-[24px] leading-none text-ink tabular-nums">
              {typeof t.v === 'number' ? <CountUp value={t.v} decimals={Number.isInteger(t.v) ? 0 : 1} format={t.fmt} /> : (t.v ?? 0)}
            </p>
            <p className="mt-1.5 text-[11px] leading-tight text-muted">{t.l}</p>
          </Link>
        ))}
      </div>
    </Panel>
  )
}

/* ── Life balance rings ────────────────────────────────── */

const GROUPS = [
  { label: 'Health', keys: ['body', 'mind'], color: '#7dd3c0' },
  { label: 'Wealth', keys: ['work', 'money'], color: '#a78bfa' },
  { label: 'People', keys: ['love', 'family'], color: '#ef6b8a' },
  { label: 'Joy', keys: ['home', 'fun'], color: '#f6b97b' },
]

export function BalanceRings({ latest }) {
  const r = latest?.ratings || {}
  const vals = GROUPS.map((g) => {
    const xs = g.keys.map((k) => r[k]).filter((v) => v != null)
    return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length / 10 : 0
  })
  const all = AREAS.map((a) => r[a.key]).filter((v) => v != null)
  const avg = all.length ? Math.round((all.reduce((a, b) => a + b, 0) / all.length) * 10) : 0
  const size = 200
  return (
    <Panel eyebrow="Life balance" title={latest ? 'From your last wheel' : 'Rate your wheel to see it'}>
      <div className="flex items-center gap-5">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          {GROUPS.map((g, i) => {
            const s = size - i * 34
            return (
              <div key={g.label} className="absolute" style={{ left: (size - s) / 2, top: (size - s) / 2 }}>
                <Ring value={vals[i]} size={s} stroke={12} color={g.color} />
              </div>
            )
          })}
          <div className="absolute inset-0 grid place-items-center">
            <span className="font-display text-[28px] text-ink tabular-nums">{avg}%</span>
          </div>
        </div>
        <ul className="space-y-2.5">
          {GROUPS.map((g, i) => (
            <li key={g.label} className="flex items-center gap-2 text-[12.5px]">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} />
              <span className="w-14 text-ink-soft">{g.label}</span>
              <span className="tabular-nums text-muted">{Math.round(vals[i] * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}

/* ── Consistency, last 40 weeks ────────────────────────── */

const HEAT = ['var(--surface-strong)', 'color-mix(in srgb, var(--accent) 25%, var(--surface-strong))', 'color-mix(in srgb, var(--accent) 50%, var(--surface-strong))', 'color-mix(in srgb, var(--accent) 75%, var(--surface-strong))', 'var(--accent)']

export function ConsistencyGrid({ days = [] }) {
  const weeks = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))
  const active = days.filter((d) => d.score > 0).length
  return (
    <Panel
      eyebrow="Consistency"
      title={<>Last <em className="text-accent">40 weeks</em></>}
      action={<span className="text-[11.5px] text-muted">{active} {active === 1 ? "day" : "days"} with a score</span>}
    >
      <div className="grid gap-[3px] pb-1" style={{ gridTemplateColumns: `repeat(${weeks.length || 1}, minmax(0, 1fr))` }}>
        {weeks.map((w, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {w.map((d) => {
              const lvl = heatLevel(d.score)
              return (
                <span
                  key={d.date}
                  title={d.score == null ? format(parseISO(d.date), 'd MMM') : `${format(parseISO(d.date), 'd MMM')} · ${d.score}`}
                  className={cn('aspect-square w-full rounded-[3px]', isTodayFn(parseISO(d.date)) && 'ring-1 ring-ink')}
                  style={{ background: lvl < 0 ? 'transparent' : HEAT[lvl], border: lvl < 0 ? '1px dashed var(--hairline)' : undefined }}
                />
              )
            })}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 text-[10.5px] text-muted">
        Less {HEAT.map((c, i) => <span key={i} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />)} More
      </div>
    </Panel>
  )
}

/* ── Mood calendar ─────────────────────────────────────── */

export function MoodCalendar() {
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const from = ymd(month)
  const to = ymd(endOfMonth(month))
  const { data } = useLifeDays(from, to)
  const byDate = useMemo(() => new Map((data?.days || []).map((d) => [d.date, d])), [data])
  const cells = eachDayOfInterval({ start: month, end: endOfMonth(month) })
  const lead = (getDay(month) + 6) % 7
  const moods = (data?.days || []).map((d) => d.mood).filter((m) => m != null)
  const avg = moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : null
  const good = (data?.days || []).filter((d) => d.score >= 70).length

  return (
    <Panel
      eyebrow="Mood calendar"
      title={format(month, 'MMMM yyyy')}
      action={
        <div className="flex gap-1">
          <button onClick={() => setMonth(addMonths(month, -1))} aria-label="Previous month" className="grid h-8 w-8 place-items-center rounded-full bg-surface-strong text-muted hover:text-ink">
            <ChevronLeft size={15} />
          </button>
          <button onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month" className="grid h-8 w-8 place-items-center rounded-full bg-surface-strong text-muted hover:text-ink">
            <ChevronRight size={15} />
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i} className="text-[10.5px] font-medium text-muted-soft">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`l${i}`} />
        ))}
        {cells.map((c) => {
          const d = byDate.get(ymd(c))
          const mood = d?.mood
          const today = isTodayFn(c)
          return (
            <Link
              to="/today"
              key={c.toISOString()}
              title={mood ? `${format(c, 'd MMM')} · mood ${mood}/5 · score ${d.score}` : format(c, 'd MMM')}
              className={cn(
                'relative grid aspect-square place-items-center rounded-xl text-[15px] transition-transform hover:scale-105',
                !mood && 'bg-surface-strong/60 text-[11px] text-muted-soft',
                today && 'ring-2 ring-accent',
              )}
              style={mood ? { background: `color-mix(in srgb, ${MOOD_COLORS[mood]} 70%, transparent)` } : undefined}
            >
              {mood ? MOOD_EMOJI[mood] : format(c, 'd')}
            </Link>
          )
        })}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-surface-strong/50 py-2.5">
          <p className="font-display text-[20px] text-ink tabular-nums">{moods.length}</p>
          <p className="text-[10.5px] text-muted">entries</p>
        </div>
        <div className="rounded-2xl bg-surface-strong/50 py-2.5">
          <p className="text-[20px] leading-[30px]">{avg ? MOOD_EMOJI[Math.round(avg)] : '—'}</p>
          <p className="text-[10.5px] text-muted">avg mood</p>
        </div>
        <div className="rounded-2xl bg-surface-strong/50 py-2.5">
          <p className="font-display text-[20px] text-ink tabular-nums">{good}</p>
          <p className="text-[10.5px] text-muted">good days</p>
        </div>
      </div>
    </Panel>
  )
}

/* ── This week: energy + habits ────────────────────────── */

function ChartTip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-hairline-strong bg-bg-elevated px-2.5 py-1.5 text-[11.5px] text-ink shadow-[var(--shadow)]">
      {label}: {payload[0].value}
      {unit}
    </div>
  )
}

export function WeekCharts({ days = [] }) {
  const rows = days.map((d) => ({
    day: format(parseISO(d.date), 'EEE'),
    energy: d.energy ?? 0,
    habits: d.habitsDue ? Math.round((d.habitsDone / d.habitsDue) * 100) : 0,
    score: d.score,
  }))
  const energies = days.map((d) => d.energy).filter((e) => e != null)
  const avgEnergy = energies.length ? Math.round(energies.reduce((a, b) => a + b, 0) / energies.length) : null
  const best = [...days].sort((a, b) => b.score - a.score)[0]

  return (
    <>
      <Panel
        eyebrow="Energy"
        title={
          <>
            {avgEnergy ?? '—'}
            {avgEnergy != null && '%'} <span className="text-muted">this week</span>
          </>
        }
      >
        <div className="h-[150px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 6, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="en-g" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--accent)" stopOpacity="0.95" />
                  <stop offset="1" stopColor="var(--accent)" stopOpacity="0.25" />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
              <Tooltip cursor={{ fill: 'var(--surface-hover)' }} content={<ChartTip unit="%" />} />
              <Bar dataKey="energy" fill="url(#en-g)" radius={[10, 10, 10, 10]} maxBarSize={30} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-[11.5px] text-muted">
          {best?.score ? `Best day: ${format(parseISO(best.date), 'EEEE')} · score ${best.score}` : 'Check in on Today to fill this.'}
        </p>
      </Panel>
      <Panel eyebrow="Habits this week" title={<>Day <em className="text-accent">score</em> & habits</>}>
        <div className="h-[170px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows} margin={{ top: 6, right: 4, bottom: 0, left: 4 }}>
              <defs>
                <linearGradient id="sc-g" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--accent)" stopOpacity="0.5" />
                  <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="hb-g" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f6b97b" stopOpacity="0.45" />
                  <stop offset="1" stopColor="#f6b97b" stopOpacity="0" />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
              <Tooltip
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <div className="rounded-lg border border-hairline-strong bg-bg-elevated px-2.5 py-1.5 text-[11.5px] text-ink shadow-[var(--shadow)]">
                      {label} · score {payload[0]?.payload.score} · habits {payload[0]?.payload.habits}%
                    </div>
                  ) : null
                }
              />
              <Area type="monotone" dataKey="habits" stroke="#f6b97b" strokeWidth={2} fill="url(#hb-g)" />
              <Area type="monotone" dataKey="score" stroke="var(--accent)" strokeWidth={2.5} fill="url(#sc-g)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-4 text-[11.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent" /> Day score
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#f6b97b]" /> Habits done %
          </span>
        </div>
      </Panel>
    </>
  )
}

/* ── Goals of the year ─────────────────────────────────── */

export function GoalsCard({ year, goals = [], onSave }) {
  const [title, setTitle] = useState('')
  const [area, setArea] = useState('')
  const mine = goals.filter((g) => g.year === year)
  const others = goals.filter((g) => g.year !== year)

  const commit = (nextMine) =>
    onSave({
      goals: [...others, ...nextMine].map((g) => ({
        id: g.id,
        year: g.year,
        title: g.title,
        area: g.area || '',
        progress: g.progress || 0,
        done: !!g.done,
      })),
    })

  const add = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    commit([...mine, { year, title: title.trim(), area, progress: 0, done: false }])
    setTitle('')
  }

  return (
    <Panel
      eyebrow="Goals of the year"
      title={<>{year}, <em className="text-accent">on purpose</em></>}
      action={<span className="text-[11.5px] text-muted">{mine.filter((g) => g.done).length}/{mine.length} done</span>}
    >
      <ul className="space-y-2.5">
        {mine.map((g) => {
          const a = AREA_BY_KEY[g.area]
          return (
            <li key={g.id} className="group rounded-2xl border border-hairline bg-surface-strong/40 p-3">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => commit(mine.map((x) => (x.id === g.id ? { ...x, done: !x.done, progress: !x.done ? 100 : x.progress } : x)))}
                  aria-label={g.done ? 'Mark goal not done' : 'Mark goal done'}
                  className={cn(
                    'grid h-6 w-6 shrink-0 place-items-center rounded-full border-2',
                    g.done ? 'border-accent bg-accent text-accent-contrast' : 'border-hairline-strong hover:border-accent',
                  )}
                >
                  {g.done && <Check size={12} strokeWidth={3} />}
                </button>
                <p className={cn('min-w-0 flex-1 truncate font-display text-[16px] text-ink', g.done && 'text-muted line-through')}>{g.title}</p>
                {a && <span className="text-[13px]" title={a.label}>{a.emoji}</span>}
                <button
                  onClick={() => commit(mine.filter((x) => x.id !== g.id))}
                  aria-label="Delete goal"
                  className="text-muted-soft opacity-0 transition-opacity hover:text-danger group-hover:opacity-100 focus:opacity-100"
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="mt-2 flex items-center gap-2.5 pl-8">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  defaultValue={g.progress}
                  onPointerUp={(e) => commit(mine.map((x) => (x.id === g.id ? { ...x, progress: Number(e.currentTarget.value) } : x)))}
                  onKeyUp={(e) => commit(mine.map((x) => (x.id === g.id ? { ...x, progress: Number(e.currentTarget.value) } : x)))}
                  aria-label={`${g.title} progress`}
                  className="flex-1 accent-[var(--accent)]"
                />
                <span className="w-9 text-right text-[11.5px] tabular-nums text-muted">{g.progress}%</span>
              </div>
            </li>
          )
        })}
        {mine.length === 0 && <p className="py-2 text-[13px] text-muted">Three goals is plenty. What would make {year} feel like yours?</p>}
      </ul>
      <form onSubmit={add} className="mt-3 flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={140}
          placeholder="Add a goal…"
          className="h-9 min-w-0 flex-1 rounded-full border border-hairline-strong bg-surface-strong/50 px-3.5 text-[13px] text-ink outline-none focus:border-accent"
        />
        <select
          value={area}
          onChange={(e) => setArea(e.target.value)}
          aria-label="Life area"
          className="h-9 rounded-full border border-hairline-strong bg-surface-strong/50 px-2 text-[13px] text-ink outline-none"
        >
          <option value="">Area</option>
          {AREAS.map((a) => (
            <option key={a.key} value={a.key}>
              {a.emoji} {a.label}
            </option>
          ))}
        </select>
        <Button size="sm" type="submit" className="rounded-full" aria-label="Add goal">
          <Plus size={14} />
        </Button>
      </form>
    </Panel>
  )
}

/* ── Vision board ──────────────────────────────────────── */

export function VisionBoard({ board = [], onSave }) {
  const [adding, setAdding] = useState(false)
  const [url, setUrl] = useState('')
  const [caption, setCaption] = useState('')

  const save = () => {
    if (!url) return
    onSave({ board: [...board.map(({ url: u, caption: c, year: y }) => ({ url: u, caption: c, year: y })), { url, caption: caption.trim(), year: new Date().getFullYear() }] })
    setUrl('')
    setCaption('')
    setAdding(false)
  }
  const remove = (i) =>
    onSave({ board: board.filter((_, j) => j !== i).map(({ url: u, caption: c, year: y }) => ({ url: u, caption: c, year: y })) })

  return (
    <Panel
      eyebrow="Vision board"
      title={<>Pictures of the <em className="text-accent">life you want</em></>}
      action={
        !adding && (
          <Button size="sm" variant="secondary" className="rounded-full" onClick={() => setAdding(true)}>
            <Plus size={13} /> Add picture
          </Button>
        )
      }
    >
      {adding && (
        <div className="mb-4 rounded-2xl border border-hairline-strong bg-surface-strong/40 p-3">
          <ImageUpload label="Picture" value={url} onChange={setUrl} />
          <GalleryPicker
            value={url}
            onPick={(u, c) => {
              setUrl(u)
              if (!caption) setCaption(c)
            }}
          />
          <div className="mt-3 flex gap-2">
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={120}
              placeholder="Caption (optional)"
              className="h-9 min-w-0 flex-1 rounded-full border border-hairline-strong bg-surface-strong/50 px-3.5 text-[13px] text-ink outline-none focus:border-accent"
            />
            <Button size="sm" disabled={!url} onClick={save}>
              Pin it
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>
              <X size={14} />
            </Button>
          </div>
        </div>
      )}
      {board.length === 0 && !adding ? (
        <button
          onClick={() => setAdding(true)}
          className="grid w-full place-items-center rounded-2xl border border-dashed border-hairline-strong py-10 text-center hover:border-accent"
        >
          <span className="font-display text-[18px] text-ink">Add one picture.</span>
          <span className="mt-1 text-[12px] text-muted">A place, a feeling, a person. Something to walk toward.</span>
        </button>
      ) : (
        <div className="columns-2 gap-2.5 sm:columns-3 [&>*]:mb-2.5">
          {board.map((b, i) => (
            <figure key={`${b.url}-${i}`} className="group relative break-inside-avoid overflow-hidden rounded-2xl" style={{ transform: `rotate(${((i % 3) - 1) * 0.8}deg)` }}>
              <img
                src={b.url}
                alt={b.caption || 'Vision board picture'}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                  e.currentTarget.nextSibling?.classList.remove('hidden')
                }}
                className="w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="hidden aspect-[4/3] w-full bg-gradient-to-br from-accent/40 to-[color:var(--tint-2)]/40" />
              {b.caption && (
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2 pt-6 font-display text-[14px] italic text-white">
                  {b.caption}
                </figcaption>
              )}
              <button
                onClick={() => remove(i)}
                aria-label="Remove picture"
                className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
              >
                <X size={13} />
              </button>
            </figure>
          ))}
        </div>
      )}
    </Panel>
  )
}
