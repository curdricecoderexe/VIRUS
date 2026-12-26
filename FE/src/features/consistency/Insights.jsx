import { format, parseISO } from 'date-fns'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CalendarClock, Flame, Layers, Target, TrendingUp } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Spinner } from '../../components/ui/Spinner'
import { useHabitAnalytics } from './hooks'
import { EmptyCard } from '../../components/ui/EmptyCard'

const ACCENT = '#4f8cff'
const GREEN = '#37c26b'
const GRAY = '#5f636c'

const tooltipStyle = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--hairline-strong)',
  borderRadius: 8,
  fontSize: 12,
}
const axisTick = { fontSize: 10, fill: 'var(--muted)' }

export function ConsistencyInsights() {
  const { data, isLoading } = useHabitAnalytics()

  if (isLoading || !data) {
    return (
      <div className="grid place-items-center py-16">
        <Spinner />
      </div>
    )
  }

  if (!data.totals.totalHabits) {
    return (
      <EmptyCard seed="insights-0">
        <TrendingUp size={22} className="text-muted-soft" />
        <p className="text-[13px] text-muted">Add a habit to start seeing insights here.</p>
      </EmptyCard>
    )
  }

  const { totals } = data
  const maxWeekday = Math.max(1, ...data.weekdayBreakdown.map((d) => d.count))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          icon={Layers}
          label="Habits tracked"
          value={`${totals.activeHabits}/${totals.totalHabits}`}
          hint="active / total"
        />
        <Kpi
          icon={CalendarClock}
          label="Following since"
          value={totals.earliestCreatedAt ? format(new Date(totals.earliestCreatedAt), 'd MMM yyyy') : '—'}
          hint={`Day ${totals.daysFollowing}`}
        />
        <Kpi
          icon={Target}
          label="Total completions"
          value={totals.totalCompletions}
          hint={`${totals.overallCompletionRate}% overall rate`}
        />
        <Kpi
          icon={Flame}
          label="Best streak ever"
          value={`${totals.longestStreakEver?.value ?? 0} d`}
          hint={totals.longestStreakEver?.habitName ?? '—'}
        />
      </div>

      <Card className="p-4 transition-colors hover:border-hairline-strong">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[12px] font-semibold text-ink">Overall completion rate</span>
          <span className="text-[12px] tabular-nums text-muted">{totals.overallCompletionRate}%</span>
        </div>
        <Meter pct={totals.overallCompletionRate} />
      </Card>

      <Card className="p-4 transition-colors hover:border-hairline-strong">
        <div className="mb-3 text-[12px] font-semibold text-ink">Last 30 days</div>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data.dailyTrend.map((d) => ({ label: format(parseISO(d.date), 'd MMM'), count: d.count }))}
              margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="dailyFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={ACCENT} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--hairline)" vertical={false} />
              <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval={4} />
              <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} width={24} />
              <Tooltip cursor={{ stroke: 'var(--hairline-strong)' }} contentStyle={tooltipStyle} />
              <Area
                type="monotone"
                dataKey="count"
                name="Completions"
                stroke={ACCENT}
                fill="url(#dailyFill)"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-4 transition-colors hover:border-hairline-strong">
          <div className="mb-3 text-[12px] font-semibold text-ink">Last 12 months</div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.monthlyTrend.map((m) => ({ label: format(parseISO(`${m.month}-01`), 'MMM'), count: m.count }))}
                margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--hairline)" vertical={false} />
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} width={24} />
                <Tooltip cursor={{ fill: 'var(--surface-hover)' }} contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Completions" fill={ACCENT} radius={[3, 3, 0, 0]} maxBarSize={22} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4 transition-colors hover:border-hairline-strong">
          <div className="mb-3 text-[12px] font-semibold text-ink">Best days of the week</div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weekdayBreakdown} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--hairline)" vertical={false} />
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} width={24} />
                <Tooltip
                  cursor={{ fill: 'var(--surface-hover)' }}
                  contentStyle={tooltipStyle}
                  formatter={(v, _n, p) => [`${v} · ${p.payload.pct}%`, 'Completions']}
                />
                <Bar dataKey="count" radius={[3, 3, 0, 0]} maxBarSize={22} isAnimationActive={false}>
                  {data.weekdayBreakdown.map((d) => (
                    <Cell key={d.day} fill={d.count === maxWeekday && d.count > 0 ? ACCENT : GRAY} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-4 transition-colors hover:border-hairline-strong">
          <div className="mb-3 text-[12px] font-semibold text-ink">Habit vs Learning</div>
          <TypeSplit rows={data.typeBreakdown} />
        </Card>

        <Card className="p-4 transition-colors hover:border-hairline-strong">
          <div className="mb-3 text-[12px] font-semibold text-ink">Top tags</div>
          <TagRanking tags={data.categoryBreakdown} />
        </Card>
      </div>

      <Card className="p-4 transition-colors hover:border-hairline-strong">
        <div className="mb-3 text-[12px] font-semibold text-ink">Streak leaderboard</div>
        <StreakLeaderboard habits={data.perHabit} />
      </Card>

      <Card className="p-4 transition-colors hover:border-hairline-strong">
        <div className="mb-3 text-[12px] font-semibold text-ink">Every habit, since day one</div>
        <HabitHistoryList habits={data.perHabit} />
      </Card>
    </div>
  )
}

function Kpi({ icon: Icon, label, value, hint }) {
  return (
    <Card className="p-3.5 transition-colors hover:border-hairline-strong">
      <div className="mb-1 flex items-center gap-1.5 text-muted-soft">
        <Icon size={13} />
        <span className="text-[11px]">{label}</span>
      </div>
      <div className="truncate text-lg font-semibold tabular-nums text-ink">{value}</div>
      {hint && <div className="mt-0.5 truncate text-[11px] text-muted">{hint}</div>}
    </Card>
  )
}

function Meter({ pct, color = ACCENT }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-strong">
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: color }}
      />
    </div>
  )
}

const TYPE_META = { habit: { label: 'Habit', color: ACCENT }, learning: { label: 'Learning', color: GREEN } }

function TypeSplit({ rows }) {
  const total = rows.reduce((s, r) => s + r.habitCount, 0) || 1
  return (
    <div className="space-y-3">
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-surface-strong">
        {rows
          .filter((r) => r.habitCount)
          .map((r) => (
            <div key={r.type} style={{ width: `${(r.habitCount / total) * 100}%`, background: TYPE_META[r.type].color }} />
          ))}
      </div>
      <div className="flex flex-wrap gap-4">
        {rows.map((r) => (
          <div key={r.type} className="flex items-center gap-1.5 text-[12px]">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: TYPE_META[r.type].color }} />
            <span className="text-ink-soft">{TYPE_META[r.type].label}</span>
            <span className="tabular-nums text-muted-soft">
              {r.habitCount} · {r.completions} done
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function TagRanking({ tags }) {
  if (!tags.length) {
    return <p className="text-[13px] text-muted-soft">No tags yet — add some from a habit's edit form.</p>
  }
  const top = tags.slice(0, 6)
  const restCount = tags.slice(6).reduce((s, t) => s + t.count, 0)
  const rows = restCount ? [...top, { tag: 'Other', count: restCount }] : top
  const max = Math.max(...rows.map((r) => r.count))
  return (
    <div className="space-y-1">
      {rows.map((r) => (
        <div
          key={r.tag}
          className="flex items-center gap-2 rounded-md px-1.5 py-1 text-[12px] transition-colors hover:bg-surface-hover"
        >
          <span className="w-20 shrink-0 truncate text-ink-soft">{r.tag}</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-strong">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${(r.count / max) * 100}%`, background: ACCENT }}
            />
          </div>
          <span className="w-5 shrink-0 text-right tabular-nums text-muted-soft">{r.count}</span>
        </div>
      ))}
    </div>
  )
}

function StreakLeaderboard({ habits }) {
  const rows = [...habits].sort((a, b) => b.currentStreak - a.currentStreak).slice(0, 8)
  if (!rows.some((r) => r.currentStreak > 0)) {
    return <p className="text-[13px] text-muted-soft">No active streaks yet — check off a habit today to start one.</p>
  }
  const max = Math.max(1, ...rows.map((r) => r.currentStreak))
  return (
    <div className="space-y-1">
      {rows.map((h, i) => (
        <div
          key={h.id}
          className="flex items-center gap-2 rounded-md px-1.5 py-1 text-[12px] transition-colors hover:bg-surface-hover"
        >
          <span className="w-4 shrink-0 text-right text-[10px] tabular-nums text-muted-soft">{i + 1}</span>
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: h.color }} />
          <span className="w-24 shrink-0 truncate text-ink-soft">{h.name}</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-strong">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${(h.currentStreak / max) * 100}%`, background: h.color }}
            />
          </div>
          <span className="w-10 shrink-0 text-right tabular-nums text-muted-soft">{h.currentStreak} d</span>
        </div>
      ))}
    </div>
  )
}

function HabitHistoryList({ habits }) {
  return (
    <div className="space-y-2">
      {habits.map((h) => (
        <div
          key={h.id}
          className="flex flex-wrap items-center gap-3 rounded-md border border-hairline px-3 py-2.5 transition-colors hover:border-hairline-strong hover:bg-surface-hover"
        >
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: h.color }} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-[13px] font-medium text-ink">{h.name}</span>
              {!h.active && (
                <span className="shrink-0 rounded bg-surface-strong px-1.5 py-0.5 text-[10px] text-muted-soft">
                  Archived
                </span>
              )}
              {h.type === 'learning' && (
                <span className="shrink-0 rounded bg-surface-strong px-1.5 py-0.5 text-[10px] text-muted-soft">
                  Learning
                </span>
              )}
            </div>
            <div className="mt-0.5 truncate text-[11px] text-muted-soft">
              Since {format(new Date(h.createdAt), 'd MMM yyyy')} · Day {h.daysSinceCreation}
              {h.category.length ? ` · ${h.category.join(', ')}` : ''}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3 text-[12px] text-muted">
            <span className="tabular-nums">{h.totalCompletions} done</span>
            <span className="flex items-center gap-1 tabular-nums">
              <Flame size={12} className={h.currentStreak ? 'text-warning' : 'text-muted-soft'} />
              {h.currentStreak}d
            </span>
            <span className="w-20"><Meter pct={h.completionRate} color={h.color} /></span>
            <span className="w-9 text-right tabular-nums">{h.completionRate}%</span>
          </div>
        </div>
      ))}
    </div>
  )
}
