import { useState } from 'react'
import { addDays, format } from 'date-fns'
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import { useLifeDays, useLifeProfile, useOverview, useToday, ymd } from '../features/life/hooks'
import {
  VisionCard,
  YearProgress,
  YearNumbers,
  BalanceRings,
  ConsistencyGrid,
  MoodCalendar,
  WeekCharts,
  GoalsCard,
  VisionBoard,
} from '../features/life/LifeCards'
import { LifeWheel } from '../features/life/LifeWheel'
import { ResetWizard } from '../features/life/ResetWizard'
import { Spinner } from '../components/ui/Spinner'
import { Button } from '../components/ui/Button'

export function Life() {
  const thisYear = new Date().getFullYear()
  const [year, setYear] = useState(thisYear)
  const [reset, setReset] = useState(false)
  const life = useLifeProfile()
  const { data: overview } = useOverview(year)
  const { data: today } = useToday(ymd())
  const weekFrom = ymd(addDays(new Date(), -6))
  const { data: week } = useLifeDays(weekFrom, ymd())

  if (life.isError) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-2xl border border-danger/40 bg-danger/5 p-5 text-center text-sm text-danger">
        Couldn’t load your life page. If the API was just updated, restart the backend.{' '}
        <button onClick={() => life.refetch()} className="underline">
          Retry
        </button>
      </div>
    )
  }

  if (life.isLoading || !life.profile) {
    return (
      <div className="grid place-items-center py-24">
        <Spinner />
      </div>
    )
  }

  const p = life.profile
  const latestWheel = p.wheel?.[p.wheel.length - 1]
  const doneToday =
    (today?.log?.top3 || []).filter((t) => t.text && t.done).length +
    (today?.habits || []).filter((h) => h.doneToday).length
  const openTop3 = 3 - (today?.log?.top3 || []).filter((t) => t.text && t.done).length
  // In the last weeks of the year the reset is the main event.
  const resetSeason = new Date().getMonth() === 11 || new Date().getMonth() === 0

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Vision &amp; life</p>
          <h1 className="font-display text-[34px] leading-tight text-ink">
            Project <em className="text-accent">you</em>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="glass-panel flex items-center rounded-full border border-hairline bg-surface p-1">
            <button onClick={() => setYear(year - 1)} aria-label="Previous year" className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-surface-hover hover:text-ink">
              <ChevronLeft size={15} />
            </button>
            <span className="px-2 font-display text-[16px] tabular-nums text-ink">{year}</span>
            <button onClick={() => setYear(year + 1)} disabled={year >= thisYear + 1} aria-label="Next year" className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-surface-hover hover:text-ink disabled:opacity-30">
              <ChevronRight size={15} />
            </button>
          </div>
          <Button onClick={() => setReset(true)} variant={resetSeason ? 'primary' : 'secondary'} className="rounded-full">
            <Sparkles size={14} /> {thisYear} reset · 10 min
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <VisionCard
            key={p.updatedAt}
            profile={p}
            onSave={life.update}
            chips={[
              { label: `Life wrapped · ${format(new Date(), 'MMMM yyyy')}`, to: '#numbers' },
              { label: openTop3 > 0 ? `${openTop3} of today's three still open` : 'No unfinished tasks · ✓', to: '/today' },
              { label: `Done today · ${doneToday}`, to: '/today' },
            ]}
          />
        </div>
        <div className="lg:col-span-4">
          <YearProgress year={year} daysLeft={overview?.daysLeft ?? 0} />
        </div>

        <div id="numbers" className="scroll-mt-20 lg:col-span-12">
          <YearNumbers year={year} numbers={overview?.numbers} />
        </div>

        <div className="lg:col-span-7">
          <LifeWheel key={latestWheel?.date || 'none'} wheel={p.wheel} onSave={life.addWheel} saving={life.saving} />
        </div>
        <div className="flex flex-col gap-4 lg:col-span-5 [&>section]:h-auto [&>section:last-child]:flex-1">
          <BalanceRings latest={latestWheel} />
          <GoalsCard year={year} goals={p.goals} onSave={life.update} />
        </div>

        <div className="lg:col-span-5">
          <MoodCalendar />
        </div>
        <div className="flex flex-col gap-4 lg:col-span-7 [&>section]:h-auto">
          <ConsistencyGrid days={overview?.consistency || []} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <WeekCharts days={week?.days || []} />
          </div>
        </div>

        <div className="lg:col-span-12">
          <VisionBoard board={p.board} onSave={life.update} />
        </div>
      </div>

      {reset && (
        <ResetWizard
          open={reset}
          onClose={() => setReset(false)}
          year={thisYear}
          bloomed={overview?.year === thisYear ? overview.bloomed : []}
          profile={p}
          onSave={life.update}
        />
      )}
    </div>
  )
}
