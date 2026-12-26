import { useMemo, useState } from 'react'
import { format, parseISO, startOfWeek } from 'date-fns'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import { Lightbulb, Table2, TrendingDown, TrendingUp } from 'lucide-react'
import { CountUp } from '../../components/motion/CountUp'
import { Spinner } from '../../components/ui/Spinner'
import { useTheme } from '../../context/ThemeContext'
import { cn } from '../../lib/cn'
import { useBrainAnalytics } from '../life/hooks'
import { fmtMin, inr } from './format'
import { SEQ, SERIES, areaColor } from './palette'

const RANGES = [30, 90, 180, 365]
const AXIS = { fontSize: 11, fill: 'var(--muted)' }
const GRID = { stroke: 'var(--hairline)', strokeDasharray: '0', vertical: false }
const dLabel = (d) => format(parseISO(d), 'd MMM')

function Tip({ active, payload, label, labelFmt, rows }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-hairline-strong bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] px-3 py-2 text-[12px] shadow-lg backdrop-blur">
      <p className="mb-1 text-[11px] text-muted">{labelFmt ? labelFmt(label, payload[0]?.payload) : label}</p>
      {payload.map((p) => {
        const r = rows?.[p.dataKey]
        return (
          <p key={p.dataKey} className="flex items-center gap-2 text-ink">
            <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.stroke || p.fill }} />
            <span className="text-muted">{r?.label || p.name}</span>
            <span className="ml-auto pl-3 font-medium tabular-nums">{r?.fmt ? r.fmt(p.value) : p.value}</span>
          </p>
        )
      })}
    </div>
  )
}

/** Card with a chart and a "table" toggle that shows the same numbers. */
function ChartCard({ eyebrow, title, legend, table, className, children }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <section className={cn('glass-panel flex flex-col rounded-[22px] border border-hairline bg-surface p-4 sm:p-5', className)}>
      <header className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h3 className="font-display text-[18px] leading-tight text-ink">{title}</h3>
          {legend && <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">{legend}</div>}
        </div>
        {table && (
          <button
            type="button"
            onClick={() => setAsTable((v) => !v)}
            aria-pressed={asTable}
            title={asTable ? 'Show chart' : 'Show table'}
            className={cn(
              'grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-hairline-strong text-muted hover:text-ink',
              asTable && 'border-accent text-accent',
            )}
          >
            <Table2 size={13} />
          </button>
        )}
      </header>
      <div className="min-h-0 flex-1">
        {asTable && table ? (
          <div className="max-h-[260px] overflow-auto rounded-xl border border-hairline">
            <table className="w-full text-left text-[12px]">
              <thead className="sticky top-0 bg-[color-mix(in_srgb,var(--bg)_90%,transparent)] backdrop-blur">
                <tr>
                  {table.columns.map(([, label]) => (
                    <th key={label} className="px-3 py-1.5 font-medium text-muted">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i} className="border-t border-hairline">
                    {table.columns.map(([k, label, fmt]) => (
                      <td key={label} className="px-3 py-1 tabular-nums text-ink-soft">
                        {fmt ? fmt(r[k], r) : r[k] ?? '–'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  )
}

const Key = ({ color, children, dashed }) => (
  <span className="flex items-center gap-1.5">
    <span className="inline-block h-[3px] w-3.5 rounded-full" style={{ background: dashed ? 'transparent' : color, borderTop: dashed ? `2px dashed ${color}` : undefined }} />
    {children}
  </span>
)

function Kpi({ label, value, fmt, sub, delta, deltaFmt, color }) {
  return (
    <div className="glass-panel rounded-2xl border border-hairline bg-surface px-3.5 py-3">
      <p className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[.12em] text-muted">
        {color && <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />}
        {label}
      </p>
      <p className="mt-1 font-display text-[26px] leading-none text-ink tabular-nums">
        {typeof value === 'number' ? <CountUp value={value} format={fmt} /> : value ?? '–'}
      </p>
      <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted">
        {typeof delta === 'number' && delta !== 0 && (
          <span className={cn('flex items-center gap-0.5', delta > 0 ? 'text-success' : 'text-danger')}>
            {delta > 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            {deltaFmt ? deltaFmt(delta) : `${delta > 0 ? '+' : ''}${delta}`}
          </span>
        )}
        <span className="truncate">{sub}</span>
      </p>
    </div>
  )
}

function weekly(daily) {
  const m = new Map()
  for (const d of daily) {
    const wk = format(startOfWeek(parseISO(d.date), { weekStartsOn: 1 }), 'yyyy-MM-dd')
    if (!m.has(wk)) m.set(wk, { week: wk, study: 0, tasks: 0, notes: 0, done: 0, due: 0, income: 0, expense: 0 })
    const w = m.get(wk)
    w.study += d.study
    w.tasks += d.tasksDone
    w.notes += d.notes
    w.done += d.habitsDone
    w.due += d.habitsDue
    w.income += d.income
    w.expense += d.expense
  }
  return [...m.values()].map((w) => ({ ...w, studyH: Math.round((w.study / 60) * 10) / 10, habitRate: w.due ? Math.round((w.done / w.due) * 100) : 0 }))
}

const strength = (r) => (Math.abs(r) >= 0.5 ? 'strongly' : Math.abs(r) >= 0.3 ? 'clearly' : 'slightly')

function insightsFrom(a) {
  const out = []
  const { totals: t, compare: c, byWeekday, byHour, habits, spending, correlations: k, tasks } = a
  if (c.window && c.prevScore > 5) {
    const d = Math.round(c.recentScore - c.prevScore)
    out.push(d >= 0 ? `Your last 30 days average ${c.recentScore} — up ${d} points on the 30 days before. Keep going.` : `Your last 30 days average ${c.recentScore}, ${-d} points below the month before. Small wins first.`)
  }
  const bestDay = [...byWeekday].sort((x, y) => y.score - x.score)[0]
  const worstDay = [...byWeekday].sort((x, y) => x.score - y.score)[0]
  if (bestDay?.score) out.push(`${bestDay.day} is your strongest day (avg score ${bestDay.score}); ${worstDay.day} is the weakest (${worstDay.score}).`)
  const peak = [...byHour].sort((x, y) => y.study - x.study)[0]
  if (peak?.study) out.push(`You focus most around ${String(peak.hour).padStart(2, '0')}:00 — ${fmtMin(peak.study)} studied in that hour over this range.`)
  if (typeof k.sleep === 'number' && Math.abs(k.sleep) >= 0.2)
    out.push(`Sleep ${k.sleep > 0 ? 'lifts' : 'drags'} your day ${strength(k.sleep)}: more sleep goes with a ${k.sleep > 0 ? 'higher' : 'lower'} day score (r = ${k.sleep}).`)
  if (typeof k.mood === 'number' && Math.abs(k.mood) >= 0.2) out.push(`Mood and day score move together ${strength(k.mood)} (r = ${k.mood}).`)
  if (habits.length > 1) out.push(`Most consistent habit: ${habits[0].name} (${habits[0].rate}%). Needs care: ${habits.at(-1).name} (${habits.at(-1).rate}%).`)
  if (spending.length && t.expense) out.push(`${spending[0].name} is your biggest spend — ${Math.round((spending[0].amount / t.expense) * 100)}% of ${inr(t.expense)}.`)
  if (tasks.overdue) out.push(`${tasks.overdue} open task${tasks.overdue === 1 ? ' is' : 's are'} past due. Clear or reschedule them to lighten your head.`)
  if (t.bestStreak > 2) out.push(`Best run: ${t.bestStreak} days in a row of showing up (score ≥ 40). Current run: ${t.currentStreak}.`)
  return out
}

function Heatmap({ daily, mode }) {
  const ramp = SEQ[mode === 'light' ? 'light' : 'dark']
  const [tip, setTip] = useState(null)
  const cells = useMemo(() => {
    if (!daily.length) return []
    const first = parseISO(daily[0].date)
    const lead = (first.getDay() + 6) % 7
    return [...Array(lead).fill(null), ...daily]
  }, [daily])
  const level = (s) => (s >= 80 ? 4 : s >= 60 ? 3 : s >= 40 ? 2 : s > 0 ? 1 : 0)
  return (
    <div className="relative">
      <div className="overflow-x-auto pb-1">
      <div className="grid w-max grid-flow-col gap-[3px]" style={{ gridTemplateRows: 'repeat(7, 13px)', gridAutoColumns: '13px' }}>
        {cells.map((d, i) =>
          d ? (
            <button
              key={d.date}
              type="button"
              aria-label={`${dLabel(d.date)}: score ${d.score}`}
              onPointerEnter={(e) => setTip({ d, x: e.currentTarget.offsetLeft, y: e.currentTarget.offsetTop })}
              onPointerLeave={() => setTip(null)}
              onFocus={(e) => setTip({ d, x: e.currentTarget.offsetLeft, y: e.currentTarget.offsetTop })}
              onBlur={() => setTip(null)}
              className="h-[13px] w-[13px] rounded-[3px] outline-none ring-accent focus-visible:ring-2"
              style={{ background: level(d.score) ? ramp[level(d.score)] : 'var(--surface-strong)' }}
            />
          ) : (
            <span key={`p${i}`} />
          ),
        )}
      </div>
      </div>
      {tip && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-hairline-strong bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] px-2 py-1 text-[11px] text-ink shadow backdrop-blur"
          style={{ left: tip.x + 6, top: tip.y - 4 }}
        >
          {format(parseISO(tip.d.date), 'EEE d MMM')} · score <b>{tip.d.score}</b>
          {tip.d.study ? ` · ${fmtMin(tip.d.study)} study` : ''}
        </div>
      )}
      <div className="mt-2 flex items-center justify-end gap-1 text-[10.5px] text-muted">
        Less
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: l ? ramp[l] : 'var(--surface-strong)' }} />
        ))}
        More
      </div>
    </div>
  )
}

function MiniBars({ data, dataKey, color, fmt, label }) {
  return (
    <ResponsiveContainer width="100%" height={130}>
      <BarChart data={data} margin={{ top: 6, right: 4, left: -22, bottom: 0 }} barCategoryGap={2}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="week" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={dLabel} minTickGap={24} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} allowDecimals={false} />
        <Tooltip cursor={{ fill: 'var(--surface-hover)' }} content={<Tip labelFmt={(l) => `Week of ${dLabel(l)}`} rows={{ [dataKey]: { label, fmt } }} />} />
        <Bar dataKey={dataKey} fill={color} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Everything under the brain map: KPIs, insights and charts over a range. */
export function BrainAnalytics({ areas = [] }) {
  const [days, setDays] = useState(90)
  const { data: a, isLoading, isError, refetch, isFetching } = useBrainAnalytics(days)
  const { mode } = useTheme()
  const S = SERIES[mode === 'light' ? 'light' : 'dark']
  const C = (id) => areaColor(id, mode)

  const derived = useMemo(() => {
    if (!a) return null
    const daily = a.daily.map((d, i, arr) => {
      const win = arr.slice(Math.max(0, i - 6), i + 1)
      return { ...d, ma7: Math.round(win.reduce((s, x) => s + x.score, 0) / win.length), sleepH: d.sleep ? Math.round((d.sleep / 60) * 10) / 10 : null }
    })
    return { daily, weeks: weekly(daily), insights: insightsFrom(a) }
  }, [a])

  const header = (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="eyebrow">Analytics</p>
        <h2 className="font-display text-[28px] leading-tight text-ink">
          How you&apos;re <em className="text-accent">really</em> doing
        </h2>
        <p className="text-[12.5px] text-muted">Every chart is built from your own data: day logs, study sessions, tasks, habits, notes and money.</p>
      </div>
      <div className="flex items-center gap-2">
        {isFetching && <Spinner size={14} />}
        <div className="flex rounded-xl border border-hairline-strong bg-surface-strong/60 p-0.5" role="tablist" aria-label="Range">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={days === r}
              onClick={() => setDays(r)}
              className={cn('rounded-lg px-3 py-1 text-[12.5px] transition-colors', days === r ? 'bg-accent text-accent-contrast shadow' : 'text-muted hover:text-ink')}
            >
              {r === 365 ? '1 year' : `${r} days`}
            </button>
          ))}
        </div>
      </div>
    </div>
  )

  if (isLoading) return <div className="space-y-4">{header}<div className="grid place-items-center py-16"><Spinner /></div></div>
  if (isError || !a || !derived) {
    return (
      <div className="space-y-4">
        {header}
        <div className="glass-panel grid place-items-center gap-2 rounded-[22px] border border-hairline bg-surface py-12 text-center">
          <p className="text-[13px] text-ink">Couldn&apos;t load analytics.</p>
          <button type="button" onClick={() => refetch()} className="text-[12px] text-accent underline">
            Retry
          </button>
        </div>
      </div>
    )
  }

  const t = a.totals
  const { daily, weeks, insights } = derived
  const scoreDelta = a.compare.prevScore > 5 ? Math.round(a.compare.recentScore - a.compare.prevScore) : null
  const habitDelta = a.compare.prevHabitRate !== null && a.compare.recentHabitRate !== null ? a.compare.recentHabitRate - a.compare.prevHabitRate : null
  const statusOrder = [
    ['DONE', 'Done'],
    ['IN_PROGRESS', 'In progress'],
    ['TODO', 'To do'],
    ['BLOCKED', 'Blocked'],
  ]
  const statusTotal = statusOrder.reduce((s, [k]) => s + (a.tasks.byStatus[k] || 0), 0)
  const radar = areas.filter((x) => typeof x.progress === 'number').map((x) => ({ area: x.name.split(' ')[0], progress: x.progress }))

  return (
    <div className="space-y-4">
      {header}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Kpi label="Avg day score" value={t.avgScore} fmt={(v) => Math.round(v)} delta={scoreDelta} sub={scoreDelta !== null ? 'vs month before' : `${t.goodDays} great days`} color={S[0]} />
        <Kpi label="Studied" value={t.studyMinutes} fmt={(v) => fmtMin(v)} sub={`${a.subjects.length} subjects`} color={C('study')} />
        <Kpi label="Tasks done" value={t.tasksDone} sub={`of ${t.tasksCreated} added`} color={C('work')} />
        <Kpi label="Habit rate" value={t.habitRate ?? 0} fmt={(v) => `${Math.round(v)}%`} delta={habitDelta} deltaFmt={(d) => `${d > 0 ? '+' : ''}${d} pts`} sub={`${a.habits.length} habits`} color={C('habits')} />
        <Kpi label="Showed up" value={t.showedUp} sub={`days · best run ${t.bestStreak}`} color={S[0]} />
        <Kpi label="Avg sleep" value={t.avgSleep ? Math.round(t.avgSleep) : null} fmt={(v) => fmtMin(v)} sub={t.avgMood ? `mood ${t.avgMood}/5` : 'log sleep on Today'} color={C('body')} />
        <Kpi label="Notes" value={t.notes} sub={`${t.words.toLocaleString('en-IN')} words`} color={C('notes')} />
        <Kpi label="Saved" value={t.saved} fmt={(v) => inr(v)} sub={`${inr(t.income)} in · ${inr(t.expense)} out`} color={C('money')} />
      </div>

      {/* insights */}
      {insights.length > 0 && (
        <section className="glass-panel rounded-[22px] border border-hairline bg-surface p-5">
          <p className="eyebrow flex items-center gap-1.5">
            <Lightbulb size={12} /> What your data says
          </p>
          <ul className="mt-2 grid gap-x-6 gap-y-2 md:grid-cols-2">
            {insights.map((s) => (
              <li key={s} className="flex gap-2 text-[13px] leading-relaxed text-ink-soft">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {s}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          eyebrow="Trend"
          title="Day score over time"
          legend={
            <>
              <Key color="var(--muted-soft)">Daily</Key>
              <Key color={S[0]}>7-day average</Key>
            </>
          }
          table={{ columns: [['date', 'Date', dLabel], ['score', 'Score'], ['ma7', '7-day avg']], rows: [...daily].reverse() }}
        >
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={daily} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="ba-score" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={S[0]} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={S[0]} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="date" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={dLabel} minTickGap={36} />
              <YAxis domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} ticks={[0, 40, 70, 100]} />
              <ReferenceLine y={70} stroke="var(--hairline-strong)" strokeDasharray="4 4" label={{ value: 'great', position: 'insideTopRight', fontSize: 10, fill: 'var(--muted)' }} />
              <Tooltip content={<Tip labelFmt={(l) => format(parseISO(l), 'EEE d MMM')} rows={{ score: { label: 'Score' }, ma7: { label: '7-day avg' } }} />} />
              <Line type="monotone" dataKey="score" stroke="var(--muted-soft)" strokeWidth={1} dot={false} isAnimationActive={false} />
              <Area type="monotone" dataKey="ma7" stroke={S[0]} strokeWidth={2} fill="url(#ba-score)" dot={false} activeDot={{ r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard eyebrow="Balance" title="Areas of your life" table={{ columns: [['area', 'Area'], ['progress', 'Progress', (v) => `${v}%`]], rows: radar }}>
          {radar.length >= 3 ? (
            <ResponsiveContainer width="100%" height={240}>
              <RadarChart data={radar} outerRadius="72%">
                <PolarGrid stroke="var(--hairline-strong)" />
                <PolarAngleAxis dataKey="area" tick={{ fontSize: 11, fill: 'var(--ink-soft)' }} />
                <Tooltip content={<Tip rows={{ progress: { label: 'Progress', fmt: (v) => `${v}%` } }} />} />
                <Radar dataKey="progress" stroke={S[0]} strokeWidth={2} fill={S[0]} fillOpacity={0.25} dot={{ r: 3 }} />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-16 text-center text-[12.5px] text-muted">Track a few more areas to see your balance.</p>
          )}
        </ChartCard>
      </div>

      <ChartCard eyebrow="Consistency" title="Every day, at a glance" table={{ columns: [['date', 'Date', dLabel], ['score', 'Score'], ['study', 'Study', fmtMin], ['tasksDone', 'Tasks'], ['habitsDone', 'Habits']], rows: [...daily].reverse() }}>
        <Heatmap daily={daily} mode={mode} />
      </ChartCard>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ChartCard eyebrow="Per week" title="Study hours" table={{ columns: [['week', 'Week', dLabel], ['studyH', 'Hours']], rows: weeks }}>
          <MiniBars data={weeks} dataKey="studyH" color={C('study')} label="Hours" fmt={(v) => `${v}h`} />
        </ChartCard>
        <ChartCard eyebrow="Per week" title="Tasks done" table={{ columns: [['week', 'Week', dLabel], ['tasks', 'Tasks']], rows: weeks }}>
          <MiniBars data={weeks} dataKey="tasks" color={C('work')} label="Tasks" />
        </ChartCard>
        <ChartCard eyebrow="Per week" title="Habit rate" table={{ columns: [['week', 'Week', dLabel], ['habitRate', 'Rate', (v) => `${v}%`]], rows: weeks }}>
          <MiniBars data={weeks} dataKey="habitRate" color={C('habits')} label="Rate" fmt={(v) => `${v}%`} />
        </ChartCard>
        <ChartCard eyebrow="Per week" title="Notes written" table={{ columns: [['week', 'Week', dLabel], ['notes', 'Notes']], rows: weeks }}>
          <MiniBars data={weeks} dataKey="notes" color={C('notes')} label="Notes" />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard eyebrow="Rhythm" title="Average score by weekday" table={{ columns: [['day', 'Day'], ['score', 'Avg score'], ['study', 'Avg study', fmtMin], ['tasks', 'Avg tasks'], ['habitRate', 'Habit %', (v) => `${v}%`]], rows: a.byWeekday }}>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={a.byWeekday} margin={{ top: 16, right: 4, left: -20, bottom: 0 }} barCategoryGap="22%">
              <CartesianGrid {...GRID} />
              <XAxis dataKey="day" tick={AXIS} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'var(--surface-hover)' }} content={<Tip rows={{ score: { label: 'Avg score' } }} />} />
              <Bar dataKey="score" fill={S[0]} radius={[4, 4, 0, 0]} label={{ position: 'top', fontSize: 10.5, fill: 'var(--muted)' }} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard eyebrow="Rhythm" title="When you study" table={{ columns: [['hour', 'Hour', (h) => `${String(h).padStart(2, '0')}:00`], ['study', 'Study', fmtMin], ['tasks', 'Tasks done']], rows: a.byHour }}>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={a.byHour} margin={{ top: 8, right: 4, left: -16, bottom: 0 }} barCategoryGap={2}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="hour" tick={AXIS} tickLine={false} axisLine={false} interval={2} tickFormatter={(h) => `${h}h`} />
              <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => (v >= 60 ? `${Math.round(v / 60)}h` : v)} />
              <Tooltip cursor={{ fill: 'var(--surface-hover)' }} content={<Tip labelFmt={(h) => `${String(h).padStart(2, '0')}:00 – ${String(h).padStart(2, '0')}:59`} rows={{ study: { label: 'Studied', fmt: fmtMin } }} />} />
              <Bar dataKey="study" fill={C('study')} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard eyebrow="Study" title="Time by subject" table={{ columns: [['name', 'Subject'], ['minutes', 'Time', fmtMin]], rows: a.subjects }}>
          {a.subjects.length ? (
            <ResponsiveContainer width="100%" height={Math.max(140, a.subjects.slice(0, 8).length * 34)}>
              <BarChart data={a.subjects.slice(0, 8)} layout="vertical" margin={{ top: 0, right: 56, left: 0, bottom: 0 }} barCategoryGap={6}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={96} tick={{ fontSize: 12, fill: 'var(--ink-soft)' }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'var(--surface-hover)' }} content={<Tip rows={{ minutes: { label: 'Studied', fmt: fmtMin } }} />} />
                <Bar dataKey="minutes" fill={C('study')} radius={[0, 4, 4, 0]} label={{ position: 'right', fontSize: 11, fill: 'var(--muted)', formatter: fmtMin }} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-[12.5px] text-muted">Start a focus session to see subjects here.</p>
          )}
        </ChartCard>
        <ChartCard eyebrow="Habits" title="Completion rate" table={{ columns: [['name', 'Habit'], ['done', 'Done'], ['due', 'Days'], ['rate', 'Rate', (v) => `${v}%`]], rows: a.habits }}>
          {a.habits.length ? (
            <ResponsiveContainer width="100%" height={Math.max(140, a.habits.slice(0, 8).length * 34)}>
              <BarChart data={a.habits.slice(0, 8)} layout="vertical" margin={{ top: 0, right: 44, left: 0, bottom: 0 }} barCategoryGap={6}>
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis type="category" dataKey="name" width={104} tick={{ fontSize: 12, fill: 'var(--ink-soft)' }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'var(--surface-hover)' }} content={<Tip rows={{ rate: { label: 'Rate', fmt: (v) => `${v}%` } }} />} />
                <Bar dataKey="rate" fill={C('habits')} radius={[0, 4, 4, 0]} label={{ position: 'right', fontSize: 11, fill: 'var(--muted)', formatter: (v) => `${v}%` }} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-[12.5px] text-muted">Add a habit to see how consistent you are.</p>
          )}
        </ChartCard>
        <ChartCard eyebrow="Work" title="Tasks right now" table={{ columns: [['label', 'Status'], ['n', 'Tasks']], rows: statusOrder.map(([k, label]) => ({ label, n: a.tasks.byStatus[k] || 0 })) }}>
          {statusTotal ? (
            <div className="space-y-4">
              <div className="flex h-4 gap-[2px] overflow-hidden rounded-full">
                {statusOrder.map(([k], i) =>
                  a.tasks.byStatus[k] ? <div key={k} style={{ width: `${(a.tasks.byStatus[k] / statusTotal) * 100}%`, background: S[[5, 0, 3, 7][i]] }} title={k} /> : null,
                )}
              </div>
              <ul className="grid grid-cols-2 gap-2 text-[12px]">
                {statusOrder.map(([k, label], i) => (
                  <li key={k} className="flex items-center gap-2 text-muted">
                    <span className="h-2 w-2 rounded-full" style={{ background: S[[5, 0, 3, 7][i]] }} />
                    {label}
                    <span className="ml-auto tabular-nums text-ink">{a.tasks.byStatus[k] || 0}</span>
                  </li>
                ))}
              </ul>
              <div className="grid grid-cols-3 gap-2 text-center">
                {['HIGH', 'MEDIUM', 'LOW'].map((p) => (
                  <div key={p} className="rounded-xl border border-hairline bg-surface-strong/40 py-2">
                    <p className="font-display text-[20px] text-ink">{a.tasks.openByPriority[p] || 0}</p>
                    <p className="text-[10.5px] text-muted">{p.toLowerCase()} open</p>
                  </div>
                ))}
              </div>
              {a.tasks.overdue > 0 && <p className="text-[12px] text-danger">⚠ {a.tasks.overdue} past due</p>}
            </div>
          ) : (
            <p className="py-12 text-center text-[12.5px] text-muted">No tasks yet.</p>
          )}
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          eyebrow="Body"
          title="Sleep"
          legend={<Key color="var(--muted)" dashed>8h goal</Key>}
          table={{ columns: [['date', 'Date', dLabel], ['sleepH', 'Hours']], rows: daily.filter((d) => d.sleepH).reverse() }}
        >
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={daily} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="date" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={dLabel} minTickGap={36} />
              <YAxis domain={[4, 10]} tick={AXIS} tickLine={false} axisLine={false} />
              <ReferenceLine y={8} stroke="var(--muted)" strokeDasharray="4 4" />
              <Tooltip content={<Tip labelFmt={(l) => format(parseISO(l), 'EEE d MMM')} rows={{ sleepH: { label: 'Sleep', fmt: (v) => `${v}h` } }} />} />
              <Line type="monotone" dataKey="sleepH" stroke={C('body')} strokeWidth={2} dot={false} connectNulls activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard
          eyebrow="Body"
          title="Water"
          legend={<Key color="var(--muted)" dashed>Goal</Key>}
          table={{ columns: [['date', 'Date', dLabel], ['water', 'Glasses']], rows: daily.filter((d) => d.logged).reverse() }}
        >
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={daily} margin={{ top: 8, right: 8, left: -24, bottom: 0 }} barCategoryGap={1}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="date" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={dLabel} minTickGap={36} />
              <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
              <ReferenceLine y={8} stroke="var(--muted)" strokeDasharray="4 4" />
              <Tooltip cursor={{ fill: 'var(--surface-hover)' }} content={<Tip labelFmt={(l) => format(parseISO(l), 'EEE d MMM')} rows={{ water: { label: 'Glasses' } }} />} />
              <Bar dataKey="water" fill={C('body')} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard
          eyebrow="Patterns"
          title="Sleep vs day score"
          legend={typeof a.correlations.sleep === 'number' ? <span>r = {a.correlations.sleep} · each dot is a day</span> : <span>each dot is a day</span>}
          table={{ columns: [['date', 'Date', dLabel], ['sleepH', 'Sleep h'], ['score', 'Score']], rows: daily.filter((d) => d.sleepH) }}
        >
          <ResponsiveContainer width="100%" height={190}>
            <ScatterChart margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid {...GRID} vertical />
              <XAxis type="number" dataKey="sleepH" name="Sleep" domain={[4, 10]} tick={AXIS} tickLine={false} axisLine={false} unit="h" />
              <YAxis type="number" dataKey="score" name="Score" domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} />
              <ZAxis range={[64, 64]} />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="rounded-xl border border-hairline-strong bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] px-3 py-2 text-[12px] text-ink shadow-lg backdrop-blur">
                      <p className="text-[11px] text-muted">{format(parseISO(payload[0].payload.date), 'EEE d MMM')}</p>
                      {payload[0].payload.sleepH}h sleep · score {payload[0].payload.score}
                    </div>
                  ) : null
                }
              />
              <Scatter data={daily.filter((d) => d.sleepH)} fill={C('body')} fillOpacity={0.7} stroke="var(--bg)" strokeWidth={2} />
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          eyebrow="Money"
          title="Income and spending per week"
          legend={
            <>
              <Key color={S[5]}>Income</Key>
              <Key color={S[1]}>Spending</Key>
            </>
          }
          table={{ columns: [['week', 'Week', dLabel], ['income', 'Income', inr], ['expense', 'Spending', inr]], rows: weeks }}
        >
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={weeks} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barCategoryGap="18%" barGap={2}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="week" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={dLabel} minTickGap={28} />
              <YAxis tick={AXIS} tickLine={false} axisLine={false} width={52} tickFormatter={(v) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`)} />
              <Tooltip cursor={{ fill: 'var(--surface-hover)' }} content={<Tip labelFmt={(l) => `Week of ${dLabel(l)}`} rows={{ income: { label: 'Income', fmt: inr }, expense: { label: 'Spending', fmt: inr } }} />} />
              <Bar dataKey="income" fill={S[5]} radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" fill={S[1]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard eyebrow="Money" title="Where it went" table={{ columns: [['name', 'Category'], ['amount', 'Spent', inr]], rows: a.spending }}>
          {a.spending.length ? (
            <ResponsiveContainer width="100%" height={Math.max(140, a.spending.slice(0, 7).length * 32)}>
              <BarChart data={a.spending.slice(0, 7)} layout="vertical" margin={{ top: 0, right: 70, left: 0, bottom: 0 }} barCategoryGap={6}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 12, fill: 'var(--ink-soft)' }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'var(--surface-hover)' }} content={<Tip rows={{ amount: { label: 'Spent', fmt: inr } }} />} />
                <Bar dataKey="amount" fill={C('money')} radius={[0, 4, 4, 0]} label={{ position: 'right', fontSize: 11, fill: 'var(--muted)', formatter: inr }} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-[12.5px] text-muted">Log an expense to see categories.</p>
          )}
        </ChartCard>
      </div>
    </div>
  )
}
