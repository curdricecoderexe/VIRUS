import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BookOpen, CheckCircle2, Clock, Flame, Star, Target, Timer, TrendingUp } from 'lucide-react'
import { Card, CardHeader } from '../../components/ui/Card'
import { Spinner } from '../../components/ui/Spinner'
import { cn } from '../../lib/cn'
import { useStudyTimer } from '../../context/StudyTimerContext'
import { useStudyAnalytics } from './hooks'
import { fmtDuration } from './timerEngine'
import { EmptyCard } from '../../components/ui/EmptyCard'

const ACCENT = '#4f8cff'
const GREEN = '#37c26b'
const SUBJECT_COLORS = ['#4f8cff', '#37c26b', '#a76bff', '#f5a524', '#f25f7a', '#2ec4c4', '#8a8f98']

const tooltipStyle = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--hairline-strong)',
  borderRadius: 8,
  fontSize: 12,
}
const axisTick = { fontSize: 10, fill: 'var(--muted)' }
const RANGES = [7, 30, 90]

function hourLabel(h) {
  const suffix = h < 12 ? 'am' : 'pm'
  return `${h % 12 || 12}${suffix}`
}

export function StudyAnalytics() {
  const [days, setDays] = useState(30)
  const { data, isLoading } = useStudyAnalytics(days)
  const { settings } = useStudyTimer()
  const goal = settings.dailyGoalMin

  if (isLoading || !data) {
    return (
      <div className="grid place-items-center py-16">
        <Spinner />
      </div>
    )
  }

  const { totals } = data
  const todayMin = totals.todaySeconds / 60
  const goalPct = Math.min(100, Math.round((todayMin / goal) * 100))
  const totalSubjectMin = data.bySubject.reduce((a, s) => a + s.minutes, 0) || 1
  const maxHour = Math.max(1, ...data.byHour.map((h) => h.minutes))
  const peak = data.byHour.reduce((a, h) => (h.minutes > a.minutes ? h : a), data.byHour[0])
  const maxWeekday = Math.max(1, ...data.byWeekday.map((d) => d.minutes))
  const daily = data.daily.map((d) => ({
    ...d,
    label: format(parseISO(d.date), days > 30 ? 'd MMM' : 'EEE d'),
  }))

  if (!totals.allTimeSeconds && !totals.tasksDoneRange) {
    return (
      <EmptyCard seed="studyanalytics-0">
        <TrendingUp size={22} className="text-muted-soft" />
        <p className="text-[13px] text-muted">Finish your first focus session to see analytics here.</p>
      </EmptyCard>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] text-muted">
          {format(parseISO(data.range.from), 'd MMM')} – {format(parseISO(data.range.to), 'd MMM yyyy')} · {data.range.tz}
        </p>
        <div className="inline-flex rounded-xl border border-hairline-strong bg-surface-strong/60 p-0.5">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setDays(r)}
              aria-pressed={days === r}
              className={cn(
                'rounded px-2.5 py-1 text-[12px] font-medium',
                days === r ? 'bg-surface-strong text-ink' : 'text-muted hover:text-ink',
              )}
            >
              {r}d
            </button>
          ))}
        </div>
      </div>

      {/* Today vs goal */}
      <Card className="p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="text-[12px] text-muted">Today</div>
            <div className="text-2xl font-semibold tabular-nums text-ink">
              {fmtDuration(totals.todaySeconds)}
              <span className="ml-1.5 text-sm font-normal text-muted">/ {fmtDuration(goal * 60)} goal</span>
            </div>
          </div>
          <div className="text-right text-[12px] text-muted">
            {totals.tasksDoneToday} task{totals.tasksDoneToday === 1 ? '' : 's'} done today
          </div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-strong">
          <div
            className="h-full rounded-full transition-[width] duration-500"
            style={{ width: `${goalPct}%`, background: goalPct >= 100 ? GREEN : ACCENT }}
          />
        </div>
        <div className="mt-1 text-[11px] text-muted-soft">{goalPct >= 100 ? 'Goal reached 🎉' : `${goalPct}% of daily goal`}</div>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Clock} label="This week" value={fmtDuration(totals.weekSeconds)} hint="last 7 days" />
        <Kpi icon={Flame} label="Current streak" value={`${totals.currentStreak} d`} hint={`best ${totals.longestStreak} d`} />
        <Kpi icon={CheckCircle2} label="Tasks done" value={totals.tasksDoneWeek} hint={`${totals.tasksDoneRange} in ${days}d`} />
        <Kpi icon={Timer} label="Pomodoros" value={totals.pomodoros} hint={`${totals.sessions} sessions`} />
        <Kpi icon={BookOpen} label={`Focus · ${days}d`} value={fmtDuration(totals.rangeSeconds)} hint={`${totals.daysStudied}/${days} days studied`} />
        <Kpi icon={Target} label="Avg session" value={fmtDuration(totals.avgSessionSeconds)} hint="focus time" />
        <Kpi icon={Star} label="Avg focus rating" value={totals.avgFocusRating ?? '—'} hint="out of 5" />
        <Kpi icon={TrendingUp} label="All time" value={fmtDuration(totals.allTimeSeconds)} hint="total focus" />
      </div>

      <Card>
        <CardHeader title="Daily focus" subtitle={`Minutes per day · dashed line is your ${goal}m goal`} />
        <div className="h-60 p-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="var(--hairline)" vertical={false} />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={12} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ fill: 'var(--surface-hover)' }}
                formatter={(v, n) => (n === 'focusMinutes' ? [`${Math.round(v)} min`, 'Focus'] : [v, 'Tasks done'])}
                labelFormatter={(_, p) => (p?.[0] ? format(parseISO(p[0].payload.date), 'EEE, d MMM') : '')}
              />
              <ReferenceLine y={goal} stroke={GREEN} strokeDasharray="4 4" />
              <Bar dataKey="focusMinutes" fill={ACCENT} radius={[3, 3, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Tasks completed" subtitle="Per day" />
          <div className="h-48 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="var(--hairline)" vertical={false} />
                <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={12} />
                <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--surface-hover)' }} formatter={(v) => [v, 'Tasks done']} />
                <Bar dataKey="tasksDone" fill={GREEN} radius={[3, 3, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="By subject" subtitle={`${data.bySubject.length} subject${data.bySubject.length === 1 ? '' : 's'}`} />
          <div className="space-y-2.5 p-4">
            {data.bySubject.length === 0 && <p className="text-[13px] text-muted">No sessions in this range.</p>}
            {data.bySubject.slice(0, 7).map((s, i) => (
              <div key={s.subject}>
                <div className="flex justify-between text-[12px]">
                  <span className="truncate text-ink">{s.subject}</span>
                  <span className="shrink-0 tabular-nums text-muted">
                    {fmtDuration(s.minutes * 60)} · {Math.round((s.minutes / totalSubjectMin) * 100)}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-strong">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${(s.minutes / totalSubjectMin) * 100}%`, background: SUBJECT_COLORS[i % SUBJECT_COLORS.length] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Best time of day"
            subtitle={peak.minutes ? `You focus most around ${hourLabel(peak.hour)}` : 'When your sessions start'}
          />
          <div className="flex h-36 items-end gap-[3px] px-4 pb-2 pt-4">
            {data.byHour.map((h) => (
              <div key={h.hour} className="group relative flex h-full flex-1 flex-col justify-end">
                <div
                  className="w-full rounded-sm"
                  style={{
                    height: `${Math.max(2, (h.minutes / maxHour) * 100)}%`,
                    background: h.minutes ? ACCENT : 'var(--surface-strong)',
                    opacity: h.minutes ? 0.35 + 0.65 * (h.minutes / maxHour) : 1,
                  }}
                  title={`${hourLabel(h.hour)}: ${Math.round(h.minutes)} min`}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between px-4 pb-3 text-[10px] text-muted">
            <span>12am</span>
            <span>6am</span>
            <span>12pm</span>
            <span>6pm</span>
            <span>11pm</span>
          </div>
        </Card>

        <Card>
          <CardHeader title="By weekday" subtitle="Focus minutes" />
          <div className="space-y-2 p-4">
            {data.byWeekday.map((d) => (
              <div key={d.day} className="flex items-center gap-3 text-[12px]">
                <span className="w-8 shrink-0 text-muted">{d.day}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-strong">
                  <div className="h-full rounded-full" style={{ width: `${(d.minutes / maxWeekday) * 100}%`, background: ACCENT }} />
                </div>
                <span className="w-14 shrink-0 text-right tabular-nums text-muted">{d.minutes ? fmtDuration(d.minutes * 60) : '—'}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

function Kpi({ icon: Icon, label, value, hint }) {
  return (
    <Card className="p-3.5">
      <div className="flex items-center gap-1.5 text-[12px] text-muted">
        <Icon size={13} /> {label}
      </div>
      <div className="mt-1 text-xl font-semibold tabular-nums text-ink">{value}</div>
      {hint && <div className="text-[11px] text-muted-soft">{hint}</div>}
    </Card>
  )
}
