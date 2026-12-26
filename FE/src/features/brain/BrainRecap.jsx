import { Link } from 'react-router-dom'
import { ArrowRight, Maximize2, TrendingDown, TrendingUp } from 'lucide-react'
import { RadialMap } from '../../components/RadialMap'
import { CountUp } from '../../components/motion/CountUp'
import { Panel } from '../life/Panel'
import { cn } from '../../lib/cn'
import { fmtMin } from './format'

const METRICS = [
  { k: 'score', label: 'Day score', fmt: (v) => v, suffix: '/100' },
  { k: 'studyMinutes', label: 'Studied', fmt: fmtMin },
  { k: 'tasksDone', label: 'Tasks done', fmt: (v) => v },
  { k: 'habitsDone', label: 'Habits', fmt: (v) => v, of: 'habitsTotal' },
  { k: 'top3Done', label: 'Top 3', fmt: (v) => v, suffix: '/3' },
  { k: 'water', label: 'Water', fmt: (v) => v, suffix: ' 💧' },
  { k: 'notesWritten', label: 'Notes', fmt: (v) => v },
]

/** Today vs yesterday, one tile per thing that matters. */
export function BrainRecap({ recap, compact }) {
  if (!recap) return null
  const { today, yesterday } = recap
  return (
    <div className={cn('grid gap-2', compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7')}>
      {METRICS.map((m) => {
        const v = today[m.k] || 0
        const y = yesterday[m.k] || 0
        const d = v - y
        return (
          <div key={m.k} className="rounded-2xl border border-hairline bg-surface-strong/40 px-3 py-2.5">
            <p className="text-[10.5px] font-medium uppercase tracking-[.12em] text-muted">{m.label}</p>
            <p className="mt-1 font-display text-[22px] leading-none text-ink tabular-nums">
              {m.k === 'studyMinutes' ? fmtMin(v) : <CountUp value={v} />}
              <span className="text-[12px] text-muted">{m.of ? `/${today[m.of] || 0}` : m.suffix || ''}</span>
            </p>
            <p className={cn('mt-1 flex items-center gap-1 text-[10.5px]', d > 0 ? 'text-success' : d < 0 ? 'text-danger' : 'text-muted-soft')}>
              {d > 0 ? <TrendingUp size={11} /> : d < 0 ? <TrendingDown size={11} /> : null}
              {d === 0
                ? 'same as yesterday'
                : `${d > 0 ? '+' : '−'}${m.k === 'studyMinutes' ? fmtMin(Math.abs(d)) : Math.abs(d)} vs yesterday`}
            </p>
          </div>
        )
      })}
    </div>
  )
}

/** Daily check-up card for the Today page: mini brain + recap. */
export function BrainCheckup({ data, roots, onOpen }) {
  const r = data?.recap
  return (
    <Panel
      eyebrow="Progress check-up"
      title={
        <>
          Your <em className="text-accent">brain</em> today
        </>
      }
      action={
        <Link to="/brain" className="flex items-center gap-1 rounded-full border border-hairline-strong px-3 py-1 text-[12px] text-muted hover:text-ink">
          Open map <ArrowRight size={12} />
        </Link>
      }
    >
      {!data ? (
        <p className="py-8 text-center text-[13px] text-muted">Reading your brain…</p>
      ) : (
        <div className="grid items-center gap-5 md:grid-cols-[240px_minmax(0,1fr)]">
          <div className="relative mx-auto aspect-square w-full max-w-[240px]">
            <RadialMap mini roots={roots} hub={{ title: `${data.overall}%` }} onOpen={onOpen} className="h-full w-full" />
            <button
              type="button"
              onClick={onOpen}
              className="absolute bottom-1 right-1 grid h-8 w-8 place-items-center rounded-full border border-hairline-strong bg-bg/70 text-muted backdrop-blur hover:text-ink"
              aria-label="Open the brain map full screen"
              title="Open full screen"
            >
              <Maximize2 size={13} />
            </button>
          </div>
          <div className="min-w-0 space-y-3">
            <p className="text-[13px] leading-relaxed text-muted">
              Overall you&apos;re at <span className="font-medium text-ink">{data.overall}%</span>.
              {r?.strongest && (
                <>
                  {' '}Strongest: <span className="text-ink">{r.strongest.name}</span> ({r.strongest.progress}%).
                </>
              )}
              {r?.needsLove && (
                <>
                  {' '}Needs some love: <span className="text-ink">{r.needsLove.name}</span> ({r.needsLove.progress}%).
                </>
              )}
            </p>
            <BrainRecap recap={r} compact />
          </div>
        </div>
      )}
    </Panel>
  )
}
