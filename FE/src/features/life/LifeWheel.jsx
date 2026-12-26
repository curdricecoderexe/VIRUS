import { useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { Panel } from './Panel'
import { AREAS } from './constants'
import { Button } from '../../components/ui/Button'

const C = 210
const R0 = 38
const R1 = 150
const SEG = (2 * Math.PI) / AREAS.length
const START = -Math.PI / 2 - SEG / 2

const polar = (r, a) => [C + r * Math.cos(a), C + r * Math.sin(a)]

function wedge(a0, a1, r0, r1) {
  const [x0, y0] = polar(r0, a0)
  const [x1, y1] = polar(r1, a0)
  const [x2, y2] = polar(r1, a1)
  const [x3, y3] = polar(r0, a1)
  return `M${x0} ${y0} L${x1} ${y1} A${r1} ${r1} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r0} ${r0} 0 0 0 ${x0} ${y0} Z`
}

const radiusFor = (v) => R0 + ((R1 - R0) * (v || 0)) / 10

/**
 * Tap a slice to rate that part of life 1–10 (further out = higher). The
 * dotted line is the last saved snapshot, so drift is easy to see.
 */
export function LifeWheel({ wheel = [], onSave, saving }) {
  const today = format(new Date(), 'yyyy-MM-dd')
  const latest = wheel[wheel.length - 1]
  const previous = latest?.date === today ? wheel[wheel.length - 2] : latest
  const [draft, setDraft] = useState(() =>
    Object.fromEntries(AREAS.map((a) => [a.key, latest?.date === today ? latest.ratings?.[a.key] ?? null : null])),
  )
  const [hover, setHover] = useState(null)
  const svgRef = useRef(null)
  const rated = AREAS.filter((a) => draft[a.key] != null).length

  const set = (key, v) => setDraft((d) => ({ ...d, [key]: Math.max(1, Math.min(10, v)) }))

  const onPointer = (e) => {
    const box = svgRef.current.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * 420 - C
    const y = ((e.clientY - box.top) / box.height) * 420 - C
    const r = Math.hypot(x, y)
    if (r < R0 - 4 || r > R1 + 14) return
    let a = Math.atan2(y, x) - START
    a = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
    const idx = Math.floor(a / SEG)
    const level = Math.ceil(((Math.min(r, R1) - R0) / (R1 - R0)) * 10)
    set(AREAS[idx].key, level)
  }

  const prevPoints = previous
    ? AREAS.map((a, i) => polar(radiusFor(previous.ratings?.[a.key]), START + SEG * (i + 0.5)).join(',')).join(' ')
    : null

  return (
    <Panel
      eyebrow="My life"
      title={<>How’s life <em className="text-accent">going?</em></>}
      action={
        <span className="text-right text-[11px] leading-tight text-muted">
          {previous ? (
            <>
              Dotted line is last time
              <br />
              {format(parseISO(previous.date), 'd MMM yyyy')}
            </>
          ) : (
            'Tap a slice to rate it'
          )}
        </span>
      }
    >
      <div className="flex flex-col items-center">
        <svg
          ref={svgRef}
          viewBox="0 0 420 420"
          className="w-full max-w-[400px] cursor-pointer touch-none select-none"
          onPointerDown={onPointer}
          role="group"
          aria-label="Life wheel"
        >
          <defs>
            <filter id="lw-soft" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
          </defs>
          {[2, 4, 6, 8, 10].map((v) => (
            <circle key={v} cx={C} cy={C} r={radiusFor(v)} fill="none" stroke="var(--hairline)" strokeDasharray={v === 10 ? undefined : '2 4'} />
          ))}
          {AREAS.map((a, i) => {
            const a0 = START + SEG * i + 0.02
            const a1 = START + SEG * (i + 1) - 0.02
            const v = draft[a.key]
            const mid = START + SEG * (i + 0.5)
            const [lx, ly] = polar(R1 + 34, mid)
            return (
              <g
                key={a.key}
                tabIndex={0}
                role="slider"
                aria-label={a.label}
                aria-valuemin={1}
                aria-valuemax={10}
                aria-valuenow={v ?? undefined}
                onKeyDown={(e) => {
                  if (['ArrowUp', 'ArrowRight'].includes(e.key)) {
                    e.preventDefault()
                    set(a.key, (v || 0) + 1)
                  }
                  if (['ArrowDown', 'ArrowLeft'].includes(e.key)) {
                    e.preventDefault()
                    set(a.key, (v || 2) - 1)
                  }
                }}
                onPointerEnter={() => setHover(a.key)}
                onPointerLeave={() => setHover(null)}
                className="outline-none focus-visible:[&>path:first-child]:stroke-[color:var(--ring)]"
              >
                <path d={wedge(a0, a1, R0, R1)} fill={hover === a.key ? 'var(--surface-hover)' : 'var(--surface-strong)'} stroke="transparent" strokeWidth="3" />
                {v != null && (
                  <>
                    <path d={wedge(a0, a1, R0, radiusFor(v))} fill={a.color} opacity="0.35" filter="url(#lw-soft)" />
                    <path
                      d={wedge(a0, a1, R0, radiusFor(v))}
                      fill={a.color}
                      opacity="0.9"
                      style={{ transition: 'd .4s' }}
                    />
                  </>
                )}
                <text x={lx} y={ly - 6} textAnchor="middle" fontSize="22">
                  {a.emoji}
                </text>
                <text x={lx} y={ly + 14} textAnchor="middle" fontSize="11.5" fill="var(--muted)" fontWeight="500">
                  {a.label}
                  {v != null ? ` · ${v}` : ''}
                </text>
              </g>
            )
          })}
          {prevPoints && (
            <polygon points={prevPoints} fill="none" stroke="var(--ink)" strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="3 5" pointerEvents="none" />
          )}
          <circle cx={C} cy={C} r={R0 - 4} fill="var(--bg-elevated)" stroke="var(--hairline-strong)" pointerEvents="none" />
          <text x={C} y={C + 2} textAnchor="middle" fontSize="22" fill="var(--ink)" fontFamily="var(--font-display)" pointerEvents="none">
            {rated}/8
          </text>
          <text x={C} y={C + 17} textAnchor="middle" fontSize="9.5" fill="var(--muted)" pointerEvents="none">
            rated
          </text>
        </svg>

        <div className="mt-2 flex items-center gap-2">
          <Button
            size="sm"
            disabled={rated === 0}
            loading={saving}
            onClick={() => onSave({ ratings: draft })}
          >
            Save snapshot
          </Button>
          {rated > 0 && (
            <Button size="sm" variant="ghost" onClick={() => setDraft(Object.fromEntries(AREAS.map((a) => [a.key, null])))}>
              Clear
            </Button>
          )}
        </div>
      </div>
    </Panel>
  )
}
