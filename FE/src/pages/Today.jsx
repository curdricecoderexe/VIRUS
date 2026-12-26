import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { gsap, prefersReducedMotion } from '../lib/motion'
import { addDays, format, parseISO } from 'date-fns'
import { Sunrise, Sun, Sunset, Moon, Wand2, Flame, Zap } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Scene } from '../features/life/Scene'
import { PHASES, phaseFor, seasonFor, isDarkPhase } from '../features/life/constants'
import { useToday, useUpdateDay, useHabitToggle, useTodayAgenda, useCompleteTask, useBrain, ymd } from '../features/life/hooks'
import { BrainCheckup } from '../features/brain/BrainRecap'
import { normalizeBrain } from '../features/brain/format'
import { ScoreCard, Top3Card, CheckInCard, GoodThingsCard } from '../features/life/DayCards'
import { WaterCard, SleepCard, BreatheCard } from '../features/life/BodyCards'
import { WeekStrip, HabitGarden, RhythmCard, AgendaCard } from '../features/life/FlowCards'
import { Spinner } from '../components/ui/Spinner'
import { cn } from '../lib/cn'
import { useTheme } from '../context/ThemeContext'

const SCENE_KEY = 'pos.today.scene'
const PHASE_ICON = { dawn: Sunrise, day: Sun, dusk: Sunset, night: Moon }
const GREETING = { dawn: 'Good morning', day: 'Good afternoon', dusk: 'Good evening', night: 'Good evening' }
const TIPS = {
  dawn: 'Tap an emotion to begin.',
  day: 'Keep it to three. The rest can wait.',
  dusk: 'Wind down. Write three good things.',
  night: 'Every star is shining. Rest well.',
}

/** Re-render every minute so the scene follows the clock. */
function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])
  return now
}

function Hero({ phase, setOverride, override, season, name, date, today }) {
  const dark = isDarkPhase(phase)
  const habitsDue = today?.habits?.filter((h) => h.dueToday) || []
  const bloom = habitsDue.filter((h) => h.doneToday).length
  const root = useRef(null)

  // Layers drift with the pointer (deeper layers move more); title rises in.
  useLayoutEffect(() => {
    if (!root.current || prefersReducedMotion()) return undefined
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-today-word]', { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, stagger: 0.08, ease: 'expo.out', delay: 0.1 })
      gsap.fromTo('[data-today-fade]', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08, ease: 'expo.out', delay: 0.4 })
      const layers = gsap.utils.toArray('[data-depth]')
      gsap.set(layers, { scale: 1.05, transformOrigin: '50% 50%' })
      const movers = layers.map((el) => ({
        d: Number(el.dataset.depth),
        x: gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3.out' }),
        y: gsap.quickTo(el, 'y', { duration: 1.4, ease: 'power3.out' }),
      }))
      const onMove = (e) => {
        const b = root.current.getBoundingClientRect()
        const nx = (e.clientX - b.left) / b.width - 0.5
        const ny = (e.clientY - b.top) / b.height - 0.5
        movers.forEach((m) => {
          m.x(nx * -28 * m.d)
          m.y(ny * -12 * m.d)
        })
      }
      root.current.addEventListener('pointermove', onMove)
      return () => root.current?.removeEventListener('pointermove', onMove)
    }, root)
    return () => ctx.revert()
  }, [season])

  return (
    <section ref={root} className="relative h-[300px] overflow-hidden rounded-[28px] border border-hairline shadow-[var(--shadow)] sm:h-[330px]">
      <Scene phase={phase} season={season} className="absolute inset-0 h-full w-full" />
      <div className={cn('absolute inset-0', dark ? 'bg-gradient-to-b from-black/10 via-transparent to-black/30' : 'bg-gradient-to-b from-white/10 via-transparent to-white/10')} />

      <div className={cn('relative flex h-full flex-col justify-between p-5 sm:p-7', dark ? 'text-white' : 'text-[#2b2233]')}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-[34px] leading-[1.05] sm:text-[46px]" style={{ color: 'inherit' }}>
              {`${GREETING[phase]},`.split(' ').map((w, i) => (
                <span key={i} className="inline-block overflow-hidden pb-1 align-bottom">
                  <span data-today-word className="inline-block">
                    {w}&nbsp;
                  </span>
                </span>
              ))}
              <span className="inline-block overflow-hidden pb-1 align-bottom">
                <em data-today-word className="inline-block">
                  {name}
                </em>
              </span>
            </h1>
            <p data-today-fade className={cn('mt-2 text-[13px]', dark ? 'text-white/75' : 'text-black/55')}>
              {format(parseISO(date), 'EEEE d MMMM')}. {TIPS[phase]}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span className={cn('flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold backdrop-blur', dark ? 'bg-white/15' : 'bg-white/55')}>
              <Flame size={13} className="text-[#ff9a4d]" /> {today?.daysLoggedThisYear ?? 0} {today?.daysLoggedThisYear === 1 ? "day" : "days"}
            </span>
            <span className={cn('flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold backdrop-blur', dark ? 'bg-white/15' : 'bg-white/55')}>
              <Zap size={13} className="text-[#f6c544]" /> {today?.score ?? 0} today
            </span>
          </div>
        </div>

        <div className={cn('flex w-fit items-center gap-3 rounded-full py-1.5 pl-1.5 pr-2 backdrop-blur-md', dark ? 'bg-black/25' : 'bg-white/55')}>
          <span className="flex items-center gap-2 rounded-full pl-1 pr-2">
            <span className={cn('grid h-9 w-9 place-items-center rounded-full text-[12px] font-bold', dark ? 'bg-white/15' : 'bg-white/80')}>
              🌸
            </span>
            <span className="leading-tight">
              <span className="block text-[14px] font-semibold tabular-nums">
                {bloom}/{habitsDue.length}
              </span>
              <span className={cn('block text-[10.5px]', dark ? 'text-white/70' : 'text-black/50')}>in bloom</span>
            </span>
          </span>
          <span className={cn('h-6 w-px', dark ? 'bg-white/20' : 'bg-black/10')} />
          {PHASES.map((p) => {
            const Icon = PHASE_ICON[p]
            return (
              <button
                key={p}
                onClick={() => setOverride(override === p ? null : p)}
                aria-label={`Show ${p} scene`}
                aria-pressed={phase === p}
                className={cn(
                  'grid h-8 w-8 place-items-center rounded-full transition-all',
                  phase === p ? (dark ? 'bg-white text-[#1b2050]' : 'bg-[#2b2233] text-white') : dark ? 'hover:bg-white/15' : 'hover:bg-black/5',
                )}
              >
                <Icon size={15} />
              </button>
            )
          })}
          {override && (
            <button onClick={() => setOverride(null)} aria-label="Follow the clock" title="Follow the clock" className={cn('grid h-8 w-8 place-items-center rounded-full', dark ? 'hover:bg-white/15' : 'hover:bg-black/5')}>
              <Wand2 size={14} />
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

export function Today() {
  const { user } = useAuth()
  const now = useClock()
  const [date, setDate] = useState(() => ymd())
  const [override, setOverrideState] = useState(() => {
    try {
      return localStorage.getItem(SCENE_KEY) || null
    } catch {
      return null
    }
  })
  const setOverride = (v) => {
    setOverrideState(v)
    try {
      if (v) localStorage.setItem(SCENE_KEY, v)
      else localStorage.removeItem(SCENE_KEY)
    } catch {
      /* fine */
    }
  }

  const { data: today, isLoading, isError, refetch } = useToday(date)
  const update = useUpdateDay(date)
  const habitToggle = useHabitToggle(date)
  const isToday = date === ymd(now)
  const { data: agenda } = useTodayAgenda(date)
  const completeTask = useCompleteTask()
  const navigate = useNavigate()
  const brain = useBrain()
  const { mode } = useTheme()
  const brainRoots = useMemo(() => normalizeBrain(brain.data?.areas, mode), [brain.data, mode])

  const save = useCallback((body) => update.mutate(body), [update])
  const logBreath = useCallback((mins) => update.mutate({ addBreathMinutes: mins }), [update])

  const phase = override || phaseFor(now)
  const season = seasonFor(now)
  const name = user?.name?.split(' ')[0] || 'friend'
  const log = today?.date === date ? today.log : null

  return (
    <div className="space-y-4">
      <Hero
        phase={phase}
        override={override}
        setOverride={setOverride}
        season={season}
        name={name}
        date={date}
        today={today}
      />

      <WeekStrip
        week={today?.week || []}
        selected={date}
        onSelect={setDate}
        onShift={(n) => setDate(format(addDays(parseISO(date), n), 'yyyy-MM-dd'))}
      />
      {!isToday && (
        <p className="text-center text-[12px] text-muted">
          Looking at {format(parseISO(date), 'EEEE d MMMM')}.{' '}
          <button onClick={() => setDate(ymd())} className="text-accent hover:underline">
            Back to today
          </button>
        </p>
      )}

      {isError ? (
        <div className="rounded-2xl border border-danger/40 bg-danger/5 p-4 text-sm text-danger">
          Couldn’t load your day.{' '}
          <button onClick={() => refetch()} className="underline">
            Retry
          </button>
        </div>
      ) : isLoading || !log ? (
        <div className="grid place-items-center py-16">
          <Spinner />
        </div>
      ) : (
        // Keyed by date so each card's local edit state starts fresh per day.
        <div key={date} className="grid grid-cols-1 gap-4 md:grid-cols-6 lg:grid-cols-12">
          <div className="md:col-span-3 lg:col-span-4">
            <ScoreCard today={today} />
          </div>
          <div className="md:col-span-3 lg:col-span-4">
            <Top3Card log={log} onSave={save} />
          </div>
          <div className="md:col-span-6 lg:col-span-4">
            <CheckInCard log={log} onSave={save} />
          </div>

          <div className="md:col-span-3 lg:col-span-3">
            <WaterCard glasses={log.water || 0} goal={today.goals.waterGoal} onChange={(water) => save({ water })} />
          </div>
          <div className="md:col-span-3 lg:col-span-4">
            <SleepCard minutes={log.sleepMinutes} goal={today.goals.sleepGoalMinutes} onSave={save} />
          </div>
          <div className="md:col-span-6 lg:col-span-5">
            <RhythmCard week={today.week} rhythm={today.rhythm} year={date.slice(0, 4)} />
          </div>

          <div className="md:col-span-6 lg:col-span-8">
            <HabitGarden habits={today.habits} onToggle={(v) => habitToggle.mutate(v)} />
          </div>
          <div className="md:col-span-6 lg:col-span-4">
            <BreatheCard minutesToday={log.breathMinutes || 0} onLog={logBreath} />
          </div>

          <div className="md:col-span-6 lg:col-span-6">
            <AgendaCard agenda={agenda} isToday={isToday} onCompleteTask={(v) => completeTask.mutate(v)} />
          </div>
          <div className="md:col-span-6 lg:col-span-6">
            <GoodThingsCard log={log} onSave={save} />
          </div>

          {isToday && (
            <div className="md:col-span-6 lg:col-span-12">
              <BrainCheckup data={brain.data} roots={brainRoots} onOpen={() => navigate('/brain?view=full')} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
