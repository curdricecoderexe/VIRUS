import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { CountUp } from '../../components/motion/CountUp'
import { Ring } from '../life/Panel'
import { cn } from '../../lib/cn'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import { fmtValue, since } from './format'

function Bar({ value, color }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
      <div
        className="h-full rounded-full transition-[width] duration-700"
        style={{ width: `${Math.max(0, Math.min(100, value || 0))}%`, background: value >= 100 ? 'var(--success)' : color || 'var(--accent)' }}
      />
    </div>
  )
}

/** Side panel for the brain map: overview of areas, or the picked branch. */
export function BrainPanel({ data, selected, layout, onPick }) {
  const root = useRef(null)
  useLayoutEffect(() => {
    if (prefersReducedMotion() || !root.current) return undefined
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-pin]', { opacity: 0, x: 18 }, { opacity: 1, x: 0, duration: 0.7, stagger: 0.035, ease: 'expo.out', clearProps: 'transform' })
    }, root)
    return () => ctx.revert()
  }, [])

  const shell = 'glass-panel h-fit rounded-[22px] border border-hairline bg-surface p-5'

  if (!selected) {
    return (
      <aside ref={root} className={shell} data-no-reveal>
        <p data-pin className="eyebrow">Brain check-up</p>
        <div data-pin className="mt-3 flex items-center gap-4">
          <Ring value={(data.overall || 0) / 100} size={92} stroke={9}>
            <span className="font-display text-[26px] leading-none text-ink">
              <CountUp value={data.overall || 0} />
              <span className="text-[13px] text-muted">%</span>
            </span>
          </Ring>
          <div className="min-w-0">
            <h3 className="font-display text-[22px] leading-tight text-ink">
              Overall <em className="text-accent">growth</em>
            </h3>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              The average progress of every area. Click an area to see its branches.
            </p>
          </div>
        </div>
        <ul className="mt-4 space-y-1">
          {layout.roots.map((r) => {
            const a = r.raw
            return (
              <li key={r.id} data-pin>
                <button type="button" onClick={() => onPick(r.id)} className="w-full rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-hover">
                  <span className="flex items-center gap-2">
                    <span className="text-[15px]">{a.icon}</span>
                    <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink">{a.name}</span>
                    {a.today > 0 && (
                      <span className="rounded-full bg-accent-subtle px-1.5 py-0.5 text-[10px] font-medium text-accent">+{a.today} today</span>
                    )}
                    <span className="w-9 text-right text-[12px] tabular-nums text-muted">{a.progress ?? '–'}{a.progress !== null ? '%' : ''}</span>
                  </span>
                  <span className="mt-1.5 block pl-7">
                    <Bar value={a.progress ?? 0} color={r.color} />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <p data-pin className="mt-4 rounded-xl border border-hairline bg-surface-strong/40 p-3 text-[11.5px] leading-relaxed text-muted">
          Strips on the outer ring are the things you track: the <span className="text-ink">dashed outline</span> is the goal, the{' '}
          <span className="text-ink">dots</span> are how far you got. Green means done.
        </p>
      </aside>
    )
  }

  const n = selected.raw
  const color = selected.color
  return (
    <aside ref={root} className={cn(shell, 'max-h-[min(80vh,820px)] overflow-y-auto')} data-no-reveal>
      <p data-pin className="eyebrow">
        {selected.root.raw.icon} {selected.depth === 0 ? 'Area' : selected.root.name}
      </p>
      <h3 data-pin className={cn('mt-1 font-display text-[26px] leading-tight', n.done && !n.empty ? 'text-muted' : 'text-ink')}>
        {selected.name}
      </h3>
      <p data-pin className="mt-1 text-[13px]" style={{ color: color || 'var(--accent)' }}>
        {fmtValue(n)}
      </p>
      {typeof n.progress === 'number' && (
        <div data-pin className="mt-3">
          <Bar value={n.progress} color={color} />
          <p className="mt-1 text-right text-[10.5px] tabular-nums text-muted-soft">{n.progress}%</p>
        </div>
      )}
      <div data-pin className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-muted">
        {n.today > 0 && <span>+{n.today} today</span>}
        {n.todayOf > 0 && <span>{n.today || 0}/{n.todayOf} done today</span>}
        {n.lastAt && <span>last active {since(n.lastAt)}</span>}
      </div>

      {n.href && (
        <div data-pin className="mt-4">
          <Button as={Link} to={n.href} size="sm">
            {n.empty ? 'Start here' : 'Open'} <ArrowUpRight size={13} />
          </Button>
        </div>
      )}

      {selected.children.length > 0 && (
        <>
          <p data-pin className="mt-5 text-[11.5px] font-medium text-muted">
            {selected.children.length} {selected.children.length === 1 ? 'branch' : 'branches'}
          </p>
          <ul className="mt-1 divide-y divide-hairline">
            {selected.children.map((c) => (
              <li key={c.id} data-pin>
                <button type="button" onClick={() => onPick(c.id)} className="w-full py-2 text-left hover:text-accent">
                  <span className="flex items-center gap-2">
                    <span className={cn('h-2 w-2 shrink-0 rounded-full', c.raw.done ? 'bg-success' : 'border border-muted')} />
                    <span className={cn('min-w-0 flex-1 truncate text-[13px]', c.raw.done ? 'text-muted' : 'text-ink')}>{c.name}</span>
                    <span className="max-w-[45%] truncate text-[11px] tabular-nums text-muted">{fmtValue(c.raw)}</span>
                  </span>
                  {typeof c.raw.progress === 'number' && (
                    <span className="mt-1 block pl-4">
                      <Bar value={c.raw.progress} color={c.color} />
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  )
}
