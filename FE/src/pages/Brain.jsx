import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Maximize2, RefreshCw } from 'lucide-react'
import { PageHero } from '../components/motion/PageHero'
import { CountUp } from '../components/motion/CountUp'
import { RadialMap } from '../components/RadialMap'
import { Button } from '../components/ui/Button'
import { Spinner } from '../components/ui/Spinner'
import { useBrain } from '../features/life/hooks'
import { BrainPanel } from '../features/brain/BrainPanel'
import { BrainRecap } from '../features/brain/BrainRecap'
import { BrainAnalytics } from '../features/brain/BrainAnalytics'
import { fmtValue, normalizeBrain } from '../features/brain/format'
import { useTheme } from '../context/ThemeContext'

export function Brain() {
  const { data, isLoading, isError, refetch, isFetching } = useBrain()
  const [params, setParams] = useSearchParams()
  const full = params.get('view') === 'full'
  const setFull = (on) => setParams(on ? { view: 'full' } : {}, { replace: true })
  const { mode } = useTheme()
  const roots = useMemo(() => normalizeBrain(data?.areas, mode), [data, mode])

  return (
    <div className="space-y-5">
      <PageHero
        page="brain"
        eyebrow="Life"
        title="My"
        accent="brain"
        subtitle="Everything you're growing in one living map: study, projects, habits, goals, notes, body and money."
        actions={
          <>
            <span className="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-3.5 py-2 text-white backdrop-blur-md">
              <span className="font-display text-[26px] leading-none tabular-nums">
                <CountUp value={data?.overall ?? 0} />%
              </span>
              <span className="text-[11px] leading-tight text-white/75">
                overall
                <br />
                growth
              </span>
            </span>
            <Button size="sm" onClick={() => setFull(true)} disabled={!data}>
              <Maximize2 size={14} /> Full screen
            </Button>
          </>
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-20">
          <Spinner />
        </div>
      ) : isError || !data ? (
        <div className="glass-panel grid place-items-center gap-3 rounded-[22px] border border-hairline bg-surface py-16 text-center">
          <p className="text-[14px] text-ink">Couldn&apos;t read your brain right now.</p>
          <p className="text-[12px] text-muted">If you just updated the app, restart the API server so it has the new /life/brain route.</p>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            <RefreshCw size={13} /> Retry
          </Button>
        </div>
      ) : (
        <>
          <section data-reveal className="space-y-2">
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="eyebrow">Daily recap</p>
                <h2 className="font-display text-[22px] text-ink">
                  Today vs <em className="text-accent">yesterday</em>
                </h2>
              </div>
              {isFetching && <Spinner size={14} />}
            </div>
            <BrainRecap recap={data.recap} />
          </section>

          <RadialMap
            roots={roots}
            full={full}
            onFullChange={setFull}
            hub={{ title: `${data.overall}%`, label: 'GROWTH' }}
            describe={(n) => fmtValue(n.raw)}
            rootCaption={(n) => `${n.raw.progress ?? '–'}${n.raw.progress !== null ? '%' : ''}${n.raw.today ? ` · +${n.raw.today} today` : ''}`}
            renderPanel={(selected, { pick, layout }) => (
              <BrainPanel key={selected?.id || 'overview'} data={data} selected={selected} layout={layout} onPick={pick} />
            )}
          />

          <BrainAnalytics areas={data.areas} />
        </>
      )}
    </div>
  )
}
