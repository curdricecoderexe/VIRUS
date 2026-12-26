import { useEffect, useRef, useState } from 'react'
import { Minus, Plus, Play, Square } from 'lucide-react'
import { Panel } from './Panel'
import { cn } from '../../lib/cn'

/* ── Water ─────────────────────────────────────────────── */

export function WaterCard({ glasses = 0, goal = 8, onChange }) {
  const ratio = Math.min(1, glasses / goal)
  // Interior of the glass spans y=24..146 in the 140×160 box.
  const top = 146 - 122 * ratio
  return (
    <Panel
      eyebrow="Drink water"
      title={
        <>
          {glasses} <span className="text-muted">of {goal} glasses</span>
        </>
      }
    >
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 140 160" className="h-[150px] w-auto" aria-label={`${glasses} of ${goal} glasses`}>
          <defs>
            <clipPath id="glass-in">
              <path d="M24 22 L116 22 L106 146 Q105 152 99 152 L41 152 Q35 152 34 146 Z" />
            </clipPath>
            <linearGradient id="water-g" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8fd3ff" stopOpacity="0.95" />
              <stop offset="1" stopColor="#3b82f6" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          <g clipPath="url(#glass-in)">
            <g style={{ transform: `translateY(${top}px)`, transition: 'transform 0.9s cubic-bezier(.2,.7,.2,1)' }}>
              <g style={{ animation: 'ripple 3.5s linear infinite' }}>
                <path
                  d="M0 4 Q 17.5 -2 35 4 T 70 4 T 105 4 T 140 4 T 175 4 T 210 4 T 245 4 T 280 4 L280 200 L0 200 Z"
                  fill="url(#water-g)"
                />
              </g>
              {glasses > 0 &&
                [[46, 10], [70, 6], [92, 11]].map(([x, y], i) => (
                  <rect
                    key={i}
                    x={x - 10}
                    y={y}
                    width="20"
                    height="18"
                    rx="5"
                    fill="#ffffff"
                    opacity="0.55"
                    style={{ animation: `bob ${2.4 + i * 0.4}s ease-in-out infinite` }}
                  />
                ))}
              {[50, 78, 96].map((x, i) => (
                <circle key={i} cx={x} cy={60 + i * 18} r="2" fill="#fff" opacity="0.6" style={{ animation: `bob ${2 + i}s ease-in-out infinite` }} />
              ))}
            </g>
          </g>
          {/* glass outline + shine + measuring ticks */}
          <path d="M24 22 L116 22 L106 146 Q105 152 99 152 L41 152 Q35 152 34 146 Z" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2.5" className="text-ink" />
          <path d="M33 34 L40 140" stroke="#fff" strokeOpacity="0.35" strokeWidth="4" strokeLinecap="round" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M104 ${40 + i * 22} L96 ${40 + i * 22}`} stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" className="text-ink" />
          ))}
        </svg>

        <div className="mt-3 flex w-full items-center gap-2">
          <button
            onClick={() => onChange(Math.max(0, glasses - 1))}
            disabled={glasses === 0}
            aria-label="Remove a glass"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-hairline-strong bg-surface-strong text-ink-soft transition hover:text-ink disabled:opacity-40"
          >
            <Minus size={16} />
          </button>
          <button
            onClick={() => onChange(Math.min(30, glasses + 1))}
            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#5aa9f5] to-[#3b82f6] text-[13px] font-semibold text-white shadow-[0_8px_24px_-10px_#3b82f6] transition active:scale-[.98]"
          >
            <Plus size={15} /> Pour a glass
          </button>
        </div>
      </div>
    </Panel>
  )
}

/* ── Sleep ─────────────────────────────────────────────── */

const fmtH = (m) => (m == null ? '—' : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}`)

function sleepLine(m, goal) {
  if (m == null) return 'How did you sleep?'
  if (m < goal - 90) return 'Short night. Go easy.'
  if (m < goal) return 'Almost there. A nap would help.'
  return 'Well rested. Make it count.'
}

export function SleepCard({ minutes, goal = 480, onSave }) {
  const [value, setValue] = useState(minutes ?? 420)
  const [touched, setTouched] = useState(false)
  const shown = minutes != null || touched ? value : null
  const ratio = Math.min(1, (shown ?? 0) / goal)
  const commit = () => touched && value !== minutes && onSave({ sleepMinutes: value })

  // The moon fills from a sliver to full as sleep approaches the goal.
  const shadowX = 50 + ratio * 64
  return (
    <Panel eyebrow="Sleep" title={sleepLine(shown, goal)}>
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 100 100" className="h-[104px] w-[104px] shrink-0">
          <defs>
            <radialGradient id="moon-g" cx="0.4" cy="0.35">
              <stop offset="0" stopColor="#fffbe8" />
              <stop offset="1" stopColor="#d9d2b8" />
            </radialGradient>
            <clipPath id="moon-c">
              <circle cx="50" cy="50" r="34" />
            </clipPath>
          </defs>
          <circle cx="50" cy="50" r="46" fill="none" stroke="var(--surface-strong)" strokeWidth="5" />
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="#8b9cff"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={289}
            strokeDashoffset={289 * (1 - ratio)}
            transform="rotate(-90 50 50)"
            style={{ transition: 'stroke-dashoffset .8s' }}
          />
          <circle cx="50" cy="50" r="34" fill="url(#moon-g)" />
          {[[38, 40, 5], [60, 58, 7], [56, 34, 3.5], [40, 64, 4]].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#c9c0a0" opacity="0.5" />
          ))}
          <g clipPath="url(#moon-c)">
            <circle cx={shadowX} cy="50" r="36" fill="#1b2050" opacity="0.82" style={{ transition: 'cx .8s' }} />
          </g>
        </svg>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[34px] leading-none text-ink tabular-nums">{fmtH(shown)}</p>
          <p className="mt-1 text-[12px] text-muted">Goal {fmtH(goal)}</p>
          <input
            type="range"
            min={0}
            max={720}
            step={15}
            value={value}
            onChange={(e) => {
              setTouched(true)
              setValue(Number(e.target.value))
            }}
            onPointerUp={commit}
            onKeyUp={commit}
            aria-label="Hours slept"
            className="mt-3 w-full accent-[#8b9cff]"
          />
        </div>
      </div>
    </Panel>
  )
}

/* ── Breathe ───────────────────────────────────────────── */

const LENGTHS = [1, 3, 5, 10]
const CYCLE = 8 // seconds: 4 in, 4 out

export function BreatheCard({ minutesToday = 0, onLog }) {
  const [length, setLength] = useState(1)
  const [startedAt, setStartedAt] = useState(null)
  const [now, setNow] = useState(0)
  const [done, setDone] = useState(false)
  const logged = useRef(false)

  const running = startedAt != null
  const elapsed = running ? Math.max(0, (now - startedAt) / 1000) : 0
  const remaining = Math.max(0, length * 60 - elapsed)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [running])

  useEffect(() => {
    if (!running || remaining > 0 || logged.current) return
    logged.current = true
    onLog(length)
    setStartedAt(null)
    setDone(true)
  }, [running, remaining, length, onLog])

  const start = () => {
    logged.current = false
    setDone(false)
    const t = Date.now()
    setNow(t)
    setStartedAt(t)
  }
  const stop = () => {
    const mins = Math.floor(elapsed / 60)
    if (mins >= 1 && !logged.current) onLog(mins)
    logged.current = true
    setStartedAt(null)
  }

  const inhale = elapsed % CYCLE < CYCLE / 2
  const petals = [0, 60, 120, 180, 240, 300]

  return (
    <Panel
      eyebrow="Breathe"
      title={running ? (inhale ? 'Breathe in…' : 'Breathe out…') : done ? 'Nicely done.' : 'A minute is enough'}
      action={<span className="text-[11px] text-muted">{minutesToday} min today</span>}
    >
      <div className="flex flex-col items-center">
        <button
          onClick={running ? stop : start}
          className="relative grid h-[150px] w-[150px] place-items-center"
          aria-label={running ? 'Stop breathing session' : 'Begin breathing session'}
        >
          <div
            className="absolute inset-0"
            style={{
              animation: running ? `breathe ${CYCLE}s ease-in-out infinite` : 'none',
              transform: running ? undefined : 'scale(0.8)',
              transition: 'transform 0.6s',
            }}
          >
            {petals.map((a) => (
              <span
                key={a}
                className="absolute left-1/2 top-1/2 h-[74px] w-[74px] rounded-full mix-blend-screen"
                style={{
                  background: 'radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--accent) 55%, #7dd3c0), transparent 72%)',
                  transform: `translate(-50%, -50%) rotate(${a}deg) translateY(-30px)`,
                  opacity: 0.75,
                }}
              />
            ))}
          </div>
          <span className="relative z-10 grid h-14 w-14 place-items-center rounded-full bg-bg-elevated/70 text-ink backdrop-blur">
            {running ? (
              <span className="font-display text-[15px] tabular-nums">
                {Math.floor(remaining / 60)}:{String(Math.floor(remaining % 60)).padStart(2, '0')}
              </span>
            ) : (
              <span className="font-display text-[15px] italic">Begin</span>
            )}
          </span>
        </button>

        <div className="mt-3 flex gap-1.5">
          {LENGTHS.map((l) => (
            <button
              key={l}
              disabled={running}
              onClick={() => setLength(l)}
              className={cn(
                'rounded-full px-3 py-1 text-[12px] font-medium transition-colors disabled:opacity-50',
                length === l ? 'bg-ink text-bg' : 'bg-surface-strong text-muted hover:text-ink',
              )}
            >
              {l} min
            </button>
          ))}
        </div>
        {running && (
          <button onClick={stop} className="mt-2 flex items-center gap-1 text-[12px] text-muted hover:text-ink">
            <Square size={11} /> Stop
          </button>
        )}
        {!running && !done && (
          <button onClick={start} className="mt-2 flex items-center gap-1 text-[12px] text-accent">
            <Play size={11} /> Start {length} min
          </button>
        )}
      </div>
    </Panel>
  )
}
