import { useState } from 'react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { Flame, SlidersHorizontal, Check, Sparkles, ArrowRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useDashboard } from '../features/dashboard/useDashboard'
import { DashboardGrid } from '../features/dashboard/DashboardGrid'
import { Button } from '../components/ui/Button'
import { useBriefing, useAssistantUI } from '../features/assistant/hooks'
import { PageHero } from '../components/motion/PageHero'
import { CountUp } from '../components/motion/CountUp'
import { useToday, ymd } from '../features/life/hooks'
import { ActivityRecap } from '../features/dashboard/ActivityRecap'

function localGreeting() {
  const h = new Date().getHours()
  if (h < 5) return 'Hello'
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export function Dashboard() {
  const { user } = useAuth()
  const [customizing, setCustomizing] = useState(false)
  const dash = useDashboard()
  const { data: briefing } = useBriefing()
  const openAssistant = useAssistantUI((s) => s.openAssistant)
  const { data: today } = useToday(ymd())

  const streak = dash.widgets.streak
  const streakValue = streak && !streak.pending ? streak.current : 0
  const hiddenCount = dash.layout.filter((w) => !w.visible).length

  const first = user?.name ? `, ${user.name.split(' ')[0]}` : ''
  const heading = briefing?.greeting || `${localGreeting()}${first}`
  const headParts = heading.split(' ')

  return (
    <div className="space-y-6">
      <PageHero
        page="dashboard"
        eyebrow={briefing?.dateLabel || format(dash.date ? new Date(dash.date) : new Date(), 'EEEE, d MMMM yyyy')}
        title={headParts.length > 1 ? headParts.slice(0, -1).join(' ') : heading}
        accent={headParts.length > 1 ? headParts.at(-1) : ''}
        subtitle="Everything that matters today, in one calm place."
        actions={
          <>
            <Link
              to="/today"
              className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-3.5 py-2 text-white backdrop-blur-md transition hover:bg-white/20"
            >
              <span className="font-display text-[26px] leading-none tabular-nums">
                <CountUp value={today?.score ?? 0} />
              </span>
              <span className="text-[11px] leading-tight text-white/75">
                day score
                <br />
                open Today →
              </span>
            </Link>
            <span className="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-3.5 py-2 text-white backdrop-blur-md">
              <Flame size={16} className="text-[#ffb36b]" />
              <span className="font-display text-[26px] leading-none tabular-nums">
                <CountUp value={streakValue} />
              </span>
              <span className="text-[11px] leading-tight text-white/75">
                day
                <br />
                streak
              </span>
            </span>
            <Button
              variant={customizing ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setCustomizing((v) => !v)}
            >
              {customizing ? <Check size={14} /> : <SlidersHorizontal size={14} />}
              {customizing ? 'Done' : 'Customize'}
            </Button>
          </>
        }
      />

      {customizing && (
        <p className="glass-panel rounded-[18px] border border-hairline bg-surface px-3 py-2 text-[12px] text-muted">
          Drag the handle to reorder · toggle the eye to hide a widget · toggle
          width to span two columns. Changes save automatically.
          {hiddenCount > 0 && ` ${hiddenCount} hidden.`}
        </p>
      )}

      {briefing && !customizing && (
        <button
          onClick={() => openAssistant("Summarise what's on my plate today")}
          className="glass-panel flex w-full items-center gap-3 rounded-[20px] border border-hairline bg-surface px-4 py-3 text-left transition-colors hover:border-hairline-strong"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-accent-subtle text-accent">
            <Sparkles size={15} />
          </span>
          <span className="min-w-0 flex-1 text-[13px] text-ink-soft">
            {briefing.summary}
            {briefing.focus?.tasksDueToday?.length > 0 && (
              <span className="mt-0.5 block truncate text-[12px] text-muted">
                Next: {briefing.focus.tasksDueToday.map((t) => t.title).join(' · ')}
              </span>
            )}
          </span>
          <ArrowRight size={15} className="shrink-0 text-muted-soft" />
        </button>
      )}

      {!customizing && <ActivityRecap />}

      {dash.isError ? (
        <div className="rounded-lg border border-danger/40 bg-danger/5 p-4 text-sm text-danger">
          Couldn't load your dashboard.{' '}
          <button onClick={() => dash.refetch()} className="underline">
            Retry
          </button>
        </div>
      ) : (
        <DashboardGrid
          layout={dash.layout}
          widgets={dash.widgets}
          customizing={customizing}
          onReorder={dash.reorder}
          onToggleVisible={dash.toggleVisible}
          onToggleSpan={dash.setSpan}
        />
      )}
    </div>
  )
}
