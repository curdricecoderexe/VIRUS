import { Link, useLocation } from 'react-router-dom'
import { Pause, Play } from 'lucide-react'
import { cn } from '../../lib/cn'
import { useStudyTimer } from '../../context/StudyTimerContext'
import { PHASE_LABEL, fmtClock } from './timerEngine'

/** Compact live timer in the top bar while a study session is open (hidden on /study itself). */
export function StudyTimerPill() {
  const { timer, displayMs, pause, start } = useStudyTimer()
  const { pathname } = useLocation()
  if (!timer.session || pathname === '/study') return null

  const running = timer.status === 'running'
  const label = timer.mode === 'pomodoro' ? PHASE_LABEL[timer.phase] : 'Studying'
  const isBreak = timer.mode === 'pomodoro' && timer.phase !== 'focus'

  return (
    <div
      className={cn(
        'mr-1 flex h-8 items-center gap-1 rounded-full border pl-1 pr-3 text-[12px]',
        isBreak ? 'border-success/40 bg-success/10' : 'border-accent/40 bg-accent/10',
      )}
    >
      <button
        type="button"
        onClick={() => (running ? pause() : start())}
        aria-label={running ? 'Pause study timer' : 'Resume study timer'}
        className="grid h-6 w-6 place-items-center rounded-full text-ink hover:bg-surface-hover"
      >
        {running ? <Pause size={12} /> : <Play size={12} />}
      </button>
      <Link to="/study" className="flex items-center gap-1.5 text-ink" title="Open Study">
        <span className="font-mono font-semibold tabular-nums">{fmtClock(displayMs)}</span>
        <span className="hidden text-muted sm:inline">{timer.status === 'paused' ? 'Paused' : label}</span>
      </Link>
    </div>
  )
}
