import { useState } from 'react'
import { format } from 'date-fns'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { TrendingUp, TrendingDown, Minus, GitBranch } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Spinner } from '../components/ui/Spinner'
import { cn } from '../lib/cn'
import { Heatmap } from '../features/consistency/Heatmap'
import { useOverview, useHeatmap, METRIC_META, fmtMetric } from '../features/analytics/hooks'
import { PageHero } from '../components/motion/PageHero'

const GRAINS = ['week', 'month']
const HEATMAPS = [
  { kind: 'activity', label: 'All activity' },
  { kind: 'tasks', label: 'Tasks completed' },
  { kind: 'habits', label: 'Habit check-ins' },
]

export function Analytics() {
  const [grain, setGrain] = useState('week')
  const [hmKind, setHmKind] = useState('activity')
  const { data, isLoading } = useOverview(grain)
  const { data: hm } = useHeatmap(hmKind)

  return (
    <div className="space-y-5">
      <PageHero
        page="analytics"
        eyebrow="Insights"
        title="Signals in"
        accent="the noise"
        subtitle={<>How the pieces of your system are trending.</>}
        actions={
          <>
            <div className="flex rounded-md border border-hairline-strong p-0.5">
            {GRAINS.map((g) => (
            <button
            key={g}
            onClick={() => setGrain(g)}
            className={cn('rounded px-3 py-1 text-[12px] capitalize', grain === g ? 'bg-surface-strong text-ink' : 'text-muted')}
            >
            {g}ly
            </button>
            ))}
            </div>
          </>
        }
      />

      {isLoading || !data ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {Object.entries(data.totals).map(([metric, t]) => {
              const meta = METRIC_META[metric] || { label: metric, kind: 'count' }
              return (
                <Card key={metric} className="p-3.5">
                  <div className="text-lg font-semibold tabular-nums text-ink">{fmtMetric(t.current, meta.kind)}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted">
                    <span>{meta.label}</span>
                    <Delta value={t.delta} />
                  </div>
                </Card>
              )
            })}
          </div>

          <Card className="p-4">
            <div className="mb-3 text-[12px] font-semibold text-ink">Activity & output — last 12 {grain}s</div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={toChartData(data.series)} margin={{ top: 4, right: 4, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--hairline)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip
                    cursor={{ fill: 'var(--surface-hover)' }}
                    contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--hairline-strong)', borderRadius: 8, fontSize: 12 }}
                  />
                  <Bar dataKey="Tasks done" fill="#4f8cff" radius={[3, 3, 0, 0]} maxBarSize={18} isAnimationActive={false} />
                  <Bar dataKey="Habit check-ins" fill="#37c26b" radius={[3, 3, 0, 0]} maxBarSize={18} isAnimationActive={false} />
                  <Line dataKey="Total activity" stroke="#8b909a" strokeWidth={2} dot={false} isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="p-4">
              <div className="mb-3 text-[12px] font-semibold text-ink">Money — last 12 {grain}s</div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={toChartData(data.series)} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--hairline)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} width={48} />
                    <Tooltip
                      cursor={{ fill: 'var(--surface-hover)' }}
                      contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--hairline-strong)', borderRadius: 8, fontSize: 12 }}
                      formatter={(v, n) => [fmtMetric(v, 'money'), n]}
                    />
                    <Bar dataKey="Income" fill="#37c26b" radius={[3, 3, 0, 0]} maxBarSize={22} isAnimationActive={false} />
                    <Bar dataKey="Spending" fill="#ef6b6b" radius={[3, 3, 0, 0]} maxBarSize={22} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-4">
              <div className="mb-3 flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                <GitBranch size={13} /> GitHub
              </div>
              <p className="text-[13px] text-muted-soft">
                Connect a GitHub account to see your contribution stats here — it arrives with the integrations module.
              </p>
              <span className="mt-2 inline-block rounded bg-surface-strong px-1.5 py-0.5 font-mono text-[10px] text-muted-soft">
                roadmap phase 19
              </span>
            </Card>
          </div>

          <Card className="p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-ink">Contribution heatmap — last year</span>
              <div className="flex rounded-md border border-hairline-strong p-0.5">
                {HEATMAPS.map((h) => (
                  <button
                    key={h.kind}
                    onClick={() => setHmKind(h.kind)}
                    className={cn('rounded px-2 py-0.5 text-[11px]', hmKind === h.kind ? 'bg-surface-strong text-ink' : 'text-muted')}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>
            {hm ? (
              <Heatmap days={hm.days} from={hm.from} to={hm.to} color="#4f8cff" />
            ) : (
              <div className="grid place-items-center py-8"><Spinner /></div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}

function toChartData(series) {
  const first = Object.values(series)[0] || []
  return first.map((_, i) => {
    const row = { label: format(new Date(first[i].bucket), 'd MMM') }
    for (const [metric, points] of Object.entries(series)) {
      const meta = METRIC_META[metric]
      row[meta?.label || metric] = points[i]?.value || 0
    }
    return row
  })
}

function Delta({ value }) {
  if (value == null) return null
  const Icon = value > 0 ? TrendingUp : value < 0 ? TrendingDown : Minus
  const tone = value > 0 ? 'text-success' : value < 0 ? 'text-danger' : 'text-muted-soft'
  return (
    <span className={cn('flex items-center gap-0.5 text-[11px]', tone)}>
      <Icon size={11} />
      {Math.abs(value)}%
    </span>
  )
}
