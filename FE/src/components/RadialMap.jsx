import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, Maximize2, Minimize2, Search } from 'lucide-react'
import { cn } from '../lib/cn'
import { gsap, prefersReducedMotion } from '../lib/motion'
import { R, arcPath, fitView, focusBox, layoutTopics, linkPath, polar, relatives, sectorPath, tickRing } from '../lib/radialLayout'

const clip = (s, n = 22) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
const TICKS = tickRing(R.leaf - 22, 240, 4)
const ZOOM_BTN =
  'grid h-8 w-8 place-items-center border-b border-hairline text-[15px] text-muted last:border-0 hover:bg-surface-hover hover:text-ink'

/**
 * A radial tree you can fly around: groups near the centre, branches fanning
 * out, a strip per end node on the outer ring. Click to zoom in, Esc to back
 * out, pinch / Ctrl+scroll to zoom, drag to move, and a full-screen mode.
 *
 * roots        normalized nodes (see lib/radialLayout.js)
 * describe     node → one-line value text for tooltips
 * rootCaption  root node → caption under its name on the outer arc
 * hub          { title, label } drawn in the centre
 * renderPanel  (selected, { pick, layout }) → side panel
 * mini         static preview, no chrome; onOpen fires on click
 */
export function RadialMap({ roots, activeId, describe, rootCaption, hub, renderPanel, mini = false, onOpen, className, full: fullProp, onFullChange }) {
  const layout = useMemo(() => layoutTopics(roots), [roots])
  const [selectedId, setSelectedId] = useState(null)
  const [hover, setHover] = useState(null)
  const [query, setQuery] = useState('')
  const [fullState, setFullState] = useState(false)
  const full = fullProp ?? fullState
  const setFull = (v) => {
    const next = typeof v === 'function' ? v(full) : v
    if (onFullChange) onFullChange(next)
    else setFullState(next)
  }
  const wrap = useRef(null)
  const svg = useRef(null)
  const vb = useRef(null)
  const gesture = useRef({ pointers: new Map(), drag: null, pinch: null })
  const selRef = useRef(null)

  const selected = selectedId ? layout.byId.get(selectedId) || null : null
  const hovered = hover ? layout.byId.get(hover.id) || null : null
  const lit = useMemo(() => {
    const f = hovered || selected
    return f ? relatives(f) : null
  }, [hovered, selected])
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? layout.nodes.filter((n) => n.name.toLowerCase().includes(q)) : []
  }, [query, layout])
  const matchIds = useMemo(() => new Set(matches.map((m) => m.id)), [matches])

  const setFullRef = useRef(setFull)
  useEffect(() => {
    selRef.current = selected
    setFullRef.current = setFull
  })

  // ── camera ───────────────────────────────────────────
  const apply = useCallback(() => {
    const v = vb.current
    if (v) svg.current?.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`)
  }, [])
  const aspect = useCallback(() => {
    const b = svg.current?.getBoundingClientRect()
    return b && b.height ? b.width / b.height : 1
  }, [])
  const fly = useCallback(
    (box, instant) => {
      if (!vb.current || instant || prefersReducedMotion()) {
        vb.current = { ...box }
        apply()
        return
      }
      gsap.to(vb.current, { ...box, duration: 1.1, ease: 'expo.inOut', overwrite: true, onUpdate: apply })
    },
    [apply],
  )
  const home = useCallback(
    () => (selRef.current ? focusBox(selRef.current, aspect()) : fitView(aspect(), mini)),
    [aspect, mini],
  )

  // Fit on mount, on entering/leaving full screen and whenever the box resizes.
  useLayoutEffect(() => {
    fly(home(), true)
    const el = svg.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    let raf = 0
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => fly(home(), true))
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [fly, home, full])

  useEffect(() => {
    if (mini) return
    fly(selectedId && selRef.current ? focusBox(selRef.current, aspect()) : fitView(aspect()))
    // Only when the selection changes, not on every data refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  useEffect(() => {
    if (mini) return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape' || document.activeElement?.tagName === 'INPUT') return
      if (selRef.current) setSelectedId(null)
      else setFullRef.current(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mini])

  useEffect(() => {
    if (!full) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [full])

  // Plain scrolling keeps scrolling the page; pinch or Ctrl/⌘ + scroll zooms.
  // In full screen there is no page to scroll, so the wheel always zooms.
  useEffect(() => {
    const el = svg.current
    if (!el || mini) return undefined
    const onWheel = (e) => {
      if (!full && !e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      gsap.killTweensOf(vb.current)
      const k = Math.min(1.6, Math.max(0.6, Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))))
      zoomAt(e.clientX, e.clientY, k)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apply, full, mini])

  function toSvg(cx, cy) {
    const el = svg.current
    const p = el.createSVGPoint()
    p.x = cx
    p.y = cy
    return p.matrixTransform(el.getScreenCTM().inverse())
  }
  function zoomAt(cx, cy, k, from = vb.current) {
    const w = Math.min(4000, Math.max(140, from.w * k))
    const s = w / from.w
    const p = toSvg(cx, cy)
    vb.current = { x: p.x - (p.x - from.x) * s, y: p.y - (p.y - from.y) * s, w, h: from.h * s }
    apply()
  }
  const zoomBy = (k) => {
    const v = vb.current
    const w = Math.min(4000, Math.max(140, v.w * k))
    const h = v.h * (w / v.w)
    fly({ x: v.x + (v.w - w) / 2, y: v.y + (v.h - h) / 2, w, h })
  }
  const zoomIn = () => zoomBy(0.7)
  const zoomOut = () => zoomBy(1.4)
  const fitAll = () => (selectedId ? setSelectedId(null) : fly(fitView(aspect())))

  // ── gestures: one finger / mouse pans, two fingers pinch ──
  const onPointerDown = (e) => {
    if (mini) return
    const g = gesture.current
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (e.target.closest('[data-node]') && g.pointers.size === 1) return
    setHover(null)
    gsap.killTweensOf(vb.current)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    if (g.pointers.size === 2) {
      const [a, b] = [...g.pointers.values()]
      g.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), v: { ...vb.current } }
      g.drag = null
    } else {
      g.drag = { x: e.clientX, y: e.clientY, v: { ...vb.current }, moved: false }
    }
  }
  const onPointerMove = (e) => {
    const g = gesture.current
    if (!g.pointers.has(e.pointerId)) return
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (g.pinch && g.pointers.size >= 2) {
      const [a, b] = [...g.pointers.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (d > 0) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, g.pinch.d / d, g.pinch.v)
      return
    }
    const dr = g.drag
    if (!dr) return
    const dx = e.clientX - dr.x
    const dy = e.clientY - dr.y
    if (Math.abs(dx) + Math.abs(dy) > 4) dr.moved = true
    const scale = dr.v.w / svg.current.getBoundingClientRect().width
    vb.current = { ...dr.v, x: dr.v.x - dx * scale, y: dr.v.y - dy * scale }
    apply()
  }
  const onPointerUp = (e) => {
    const g = gesture.current
    g.pointers.delete(e.pointerId)
    if (g.pointers.size < 2) g.pinch = null
    const dr = g.drag
    g.drag = null
    if (dr && !dr.moved && !g.pointers.size && !e.target.closest('[data-node]')) setSelectedId(null)
  }

  // ── intro ────────────────────────────────────────────
  useLayoutEffect(() => {
    if (prefersReducedMotion() || !svg.current) return undefined
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
      tl.fromTo('[data-ring]', { opacity: 0, scale: 0.6, svgOrigin: '0 0' }, { opacity: 1, scale: 1, duration: 1.4, stagger: 0.08 }, 0)
        .fromTo('[data-link]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.3, stagger: 0.003, ease: 'power2.inOut' }, 0.15)
        .fromTo('[data-dot]', { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.8, stagger: 0.004, ease: 'back.out(2.2)' }, 0.35)
        .fromTo('[data-bar]', { opacity: 0, scale: 0.86, svgOrigin: '0 0' }, { opacity: 1, scale: 1, duration: 1.2, stagger: 0.004 }, 0.55)
        .fromTo('[data-label]', { opacity: 0 }, { opacity: 1, duration: 1, stagger: 0.003 }, 0.8)
    }, svg)
    return () => ctx.revert()
    // Plays once per mount; data refreshes just update in place.
  }, [full])

  const dim = (id) => (lit && !lit.has(id) ? 0.14 : 1)
  const pick = (id) => setSelectedId(id)
  const tint = (n, fallback = 'var(--ink)') => n.color || fallback

  const map = (
    <svg
      ref={svg}
      className={cn('h-full w-full select-none', mini ? 'cursor-pointer' : 'cursor-grab touch-none active:cursor-grabbing')}
      preserveAspectRatio="xMidYMid meet"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => setHover(null)}
      onClick={mini ? onOpen : undefined}
      role="img"
      aria-label="Radial map"
    >
      <defs>
        {[
          ['rm-dots', 'var(--ink)'],
          ['rm-dots-done', 'var(--success)'],
          ['rm-dots-accent', 'var(--accent)'],
        ].map(([id, c]) => (
          <pattern key={id} id={id} width="3.2" height="3.2" patternUnits="userSpaceOnUse">
            <rect width="1.8" height="1.8" style={{ fill: c }} />
          </pattern>
        ))}
        <radialGradient id="rm-glow">
          <stop offset="0" style={{ stopColor: 'var(--accent)', stopOpacity: 0.35 }} />
          <stop offset="1" style={{ stopColor: 'var(--accent)', stopOpacity: 0 }} />
        </radialGradient>
      </defs>

      <g style={{ stroke: 'var(--hairline-strong)' }} fill="none">
        <circle data-ring r={R.subject} strokeDasharray="2 6" />
        <circle data-ring r={R.leaf + 6} />
        <path data-ring d={TICKS} strokeOpacity="0.6" />
        <circle data-ring r={R.arc - 14} strokeDasharray="1 5" strokeOpacity="0.7" />
      </g>
      <circle r="190" fill="url(#rm-glow)" pointerEvents="none" />

      <g fill="none" strokeLinecap="round">
        {layout.nodes.map((n) => {
          const p = n.parent
          const d = p ? linkPath(p.angle, p.r, n.angle, n.r) : linkPath(n.angle, R.hub, n.angle, n.r)
          const on = lit?.has(n.id) && (!p || lit.has(p.id))
          return (
            <path
              key={`l-${n.id}`}
              data-link
              d={d}
              pathLength="1"
              strokeDasharray="1"
              style={{
                stroke: on ? 'var(--accent)' : tint(n),
                strokeOpacity: lit ? (on ? 0.95 : 0.06) : n.color ? 0.5 : 0.32,
                strokeWidth: on ? 1.6 : n.depth === 0 ? 1.6 : 1,
                transition: 'stroke-opacity .3s, stroke .3s',
              }}
            />
          )
        })}
      </g>

      <g>
        {layout.leaves.map((l) => {
          const base = R.leaf + 12
          const hot = activeId === l.id || matchIds.has(l.id)
          return (
            <g key={`b-${l.id}`} data-bar opacity={dim(l.id)} style={{ transition: 'opacity .3s' }}>
              {l.planLen > 0 && (
                <path
                  d={sectorPath(l.angle, layout.barW, base, base + l.planLen)}
                  fill="none"
                  style={{ stroke: l.color || 'var(--muted-soft)', strokeOpacity: 0.55 }}
                  strokeWidth="0.8"
                  strokeDasharray="2 2"
                />
              )}
              {l.spentLen > 0 ? (
                <path
                  d={sectorPath(l.angle, layout.barW, base, base + l.spentLen)}
                  fill={l.node.done ? 'url(#rm-dots-done)' : hot ? 'url(#rm-dots-accent)' : 'url(#rm-dots)'}
                />
              ) : (
                !l.planLen && <path d={sectorPath(l.angle, layout.barW, base, base + 6)} style={{ fill: 'var(--hairline-strong)' }} />
              )}
            </g>
          )
        })}
      </g>

      {!mini && (
        <g style={{ fontSize: layout.leafFont }}>
          {layout.leaves.map((l) => {
            const deg = (l.angle * 180) / Math.PI - 90
            const flip = l.angle > Math.PI
            const on = matchIds.has(l.id) || selectedId === l.id
            return (
              <text
                key={`t-${l.id}`}
                data-label
                transform={`rotate(${deg}) translate(${l.outer + 6},0)${flip ? ' rotate(180)' : ''}`}
                textAnchor={flip ? 'end' : 'start'}
                dominantBaseline="central"
                opacity={dim(l.id)}
                className="cursor-pointer"
                style={{ fill: on ? 'var(--accent)' : l.node.done ? 'var(--muted)' : 'var(--ink-soft)', transition: 'opacity .3s' }}
                onClick={() => pick(l.id)}
              >
                {l.node.done ? '✓ ' : ''}
                {clip(l.name)}
              </text>
            )
          })}
        </g>
      )}

      <g>
        {layout.roots.map((r) => {
          const a0 = r.start - layout.unit * 0.45
          const a1 = r.end + layout.unit * 0.45
          const [lx, ly] = polar(r.angle, R.arc + 20)
          const anchor = lx > 60 ? 'start' : lx < -60 ? 'end' : 'middle'
          const on = selected?.root.id === r.id || hovered?.root.id === r.id
          return (
            <g key={`s-${r.id}`} data-label opacity={lit && !lit.has(r.id) && !on ? 0.3 : 1} style={{ transition: 'opacity .3s' }}>
              <path
                d={arcPath(a0, Math.max(a1, a0 + 0.001), R.arc)}
                fill="none"
                strokeWidth={mini ? 7 : on ? 2.4 : 1.4}
                strokeLinecap="round"
                style={{ stroke: on ? 'var(--accent)' : r.color || 'var(--muted-soft)' }}
              />
              {!mini && (
                <text x={lx} y={ly + (Math.abs(lx) <= 60 ? (ly < 0 ? -10 : 14) : 0)} textAnchor={anchor} className="cursor-pointer" onClick={() => pick(r.id)}>
                  <tspan style={{ fill: on ? 'var(--accent)' : 'var(--ink)', fontSize: 17, fontFamily: 'var(--font-display)' }}>
                    {r.node.icon ? `${r.node.icon} ` : ''}
                    {r.name}
                  </tspan>
                  {rootCaption && (
                    <tspan x={lx} dy="17" style={{ fill: 'var(--muted)', fontSize: 11.5 }}>
                      {rootCaption(r.node)}
                    </tspan>
                  )}
                </text>
              )}
            </g>
          )
        })}
      </g>

      <g>
        {layout.nodes.map((n) => {
          const size = n.depth === 0 ? 10 : n.leaf ? 3.6 : 6.5
          const pct = n.leaf ? null : n.node.progress
          const active = activeId === n.id
          const isSel = selectedId === n.id
          const match = matchIds.has(n.id)
          return (
            <g
              key={`n-${n.id}`}
              data-node={mini ? undefined : ''}
              transform={`translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`}
              opacity={dim(n.id)}
              style={{ transition: 'opacity .3s' }}
              className={mini ? undefined : 'cursor-pointer outline-none'}
              tabIndex={mini ? undefined : 0}
              role={mini ? undefined : 'button'}
              aria-label={mini ? undefined : `${n.path.join(' › ')}${describe ? `, ${describe(n.node)}` : ''}`}
              onClick={
                mini
                  ? undefined
                  : (e) => {
                      e.stopPropagation()
                      pick(n.id)
                    }
              }
              onKeyDown={mini ? undefined : (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), pick(n.id))}
              onPointerEnter={
                mini
                  ? undefined
                  : (e) => {
                      if (gesture.current.drag || e.pointerType === 'touch') return
                      const b = wrap.current.getBoundingClientRect()
                      setHover({ id: n.id, x: Math.max(8, Math.min(e.clientX - b.left + 14, b.width - 270)), y: e.clientY - b.top + 14 })
                    }
              }
              onPointerLeave={mini ? undefined : () => setHover(null)}
            >
              <g data-dot>
                {!mini && <circle r={size + 9} fill="transparent" />}
                {active && (
                  <circle r={size + 4} fill="none" style={{ stroke: 'var(--accent)' }} strokeWidth="1.5">
                    <animate attributeName="r" values={`${size + 2};${size + 16}`} dur="1.6s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.9;0" dur="1.6s" repeatCount="indefinite" />
                  </circle>
                )}
                {(isSel || match) && <circle r={size + 6} fill="none" style={{ stroke: 'var(--accent)' }} strokeWidth="1.5" />}
                <circle
                  r={size}
                  style={{
                    fill: n.node.done ? 'var(--success)' : n.leaf ? n.color || 'var(--ink-soft)' : 'var(--bg)',
                    stroke: n.node.done ? 'var(--success)' : active || isSel ? 'var(--accent)' : n.color || 'var(--ink)',
                  }}
                  strokeWidth={n.leaf ? 0 : 1.4}
                />
                {typeof pct === 'number' && pct > 0 && (
                  <circle
                    r={size + 2.8}
                    fill="none"
                    pathLength="100"
                    strokeDasharray={`${pct} 100`}
                    transform="rotate(-90)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    style={{ stroke: pct >= 100 ? 'var(--success)' : n.color || 'var(--accent)' }}
                  />
                )}
                {!n.leaf && <circle r={size * 0.32} style={{ fill: n.node.done ? 'white' : n.color || 'var(--ink)' }} />}
              </g>
            </g>
          )
        })}
      </g>

      {hub && (
        <g className={mini ? undefined : 'cursor-pointer'} onClick={mini ? undefined : () => setSelectedId(null)} data-node={mini ? undefined : ''}>
          <circle data-ring r={R.hub} style={{ fill: 'var(--bg)', stroke: 'var(--accent)' }} strokeWidth={mini ? 4 : 1.5} />
          <circle data-ring r={R.hub - 7} fill="none" style={{ stroke: 'var(--hairline-strong)' }} strokeDasharray="1 3" />
          <text textAnchor="middle" y={mini ? 12 : -4} style={{ fill: 'var(--ink)', fontSize: mini ? 38 : 19, fontFamily: 'var(--font-display)' }}>
            {hub.title}
          </text>
          {!mini && (
            <text textAnchor="middle" y="14" style={{ fill: 'var(--muted)', fontSize: 9.5, letterSpacing: '.14em' }}>
              {hub.label}
            </text>
          )}
        </g>
      )}
    </svg>
  )

  if (mini) return <div className={cn('relative', className)}>{map}</div>

  const panel = renderPanel?.(selected, { pick, layout })
  const body = (
    <div className={cn(full ? 'grid h-full gap-3 lg:grid-cols-[minmax(0,1fr)_360px]' : 'grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]', className)}>
      <div
        ref={wrap}
        className={cn(
          'glass-panel relative overflow-hidden rounded-[22px] border border-hairline bg-surface',
          full ? 'h-[62dvh] lg:h-full' : 'h-[min(80vh,820px)] min-h-[440px] sm:min-h-[520px]',
        )}
        data-no-reveal
      >
        <div className="absolute left-3 right-3 top-3 z-10 flex flex-wrap items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden text-[12px] text-muted">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className={cn('shrink-0 rounded-md px-1.5 py-0.5', selected ? 'underline underline-offset-2 hover:text-ink' : 'text-ink')}
            >
              Map
            </button>
            {selected &&
              (() => {
                const chain = []
                for (let a = selected; a; a = a.parent) chain.unshift(a)
                return chain.map((a, i) => (
                  <span key={a.id} className="flex min-w-0 items-center gap-1">
                    <span className="text-muted-soft">/</span>
                    <button
                      type="button"
                      onClick={() => pick(a.id)}
                      className={cn('truncate', i === chain.length - 1 ? 'text-accent' : 'hover:text-ink')}
                    >
                      {a.name}
                    </button>
                  </span>
                ))
              })()}
          </div>
          <div className="ml-auto flex items-center gap-2">
            {selected && (
              <button
                type="button"
                onClick={() => setSelectedId(selected.parent?.id || null)}
                className="hidden items-center gap-1 rounded-lg border border-hairline-strong bg-bg/60 px-2 py-1 text-[11.5px] text-muted backdrop-blur hover:text-ink sm:flex"
              >
                <ChevronLeft size={13} /> Back <kbd className="text-[10px] text-muted-soft">Esc</kbd>
              </button>
            )}
            <label className="flex items-center gap-1.5 rounded-lg border border-hairline-strong bg-bg/60 px-2 py-1 backdrop-blur focus-within:border-accent">
              <Search size={13} className="text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && matches[0]) pick(matches[0].id)
                  if (e.key === 'Escape') setQuery('')
                }}
                placeholder="Find"
                aria-label="Find on the map"
                className="w-20 bg-transparent text-[12px] text-ink outline-none placeholder:text-muted-soft sm:w-32"
              />
              {query && <span className="text-[10.5px] tabular-nums text-muted-soft">{matches.length}</span>}
            </label>
            <button
              type="button"
              onClick={() => setFull((f) => !f)}
              aria-label={full ? 'Exit full screen' : 'Full screen'}
              title={full ? 'Exit full screen (Esc)' : 'Full screen'}
              className="grid h-[30px] w-[30px] place-items-center rounded-lg border border-hairline-strong bg-bg/60 text-muted backdrop-blur hover:text-ink"
            >
              {full ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>
        </div>

        {map}

        <div className="absolute right-3 top-14 z-10 flex flex-col overflow-hidden rounded-xl border border-hairline-strong bg-bg/60 backdrop-blur">
          <button type="button" onClick={zoomIn} aria-label="Zoom in" title="Zoom in" className={ZOOM_BTN}>
            +
          </button>
          <button type="button" onClick={zoomOut} aria-label="Zoom out" title="Zoom out" className={ZOOM_BTN}>
            −
          </button>
          <button type="button" onClick={fitAll} aria-label="Fit everything" title="Fit everything" className={ZOOM_BTN}>
            ⤢
          </button>
        </div>

        {hovered && (
          <div
            className="pointer-events-none absolute z-20 w-max max-w-[260px] rounded-xl border border-hairline-strong bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] px-3 py-2 shadow-lg backdrop-blur"
            style={{ left: hover.x, top: hover.y }}
          >
            <p className="text-[10.5px] text-muted">{hovered.path.slice(0, -1).join(' › ') || 'Group'}</p>
            <p className="text-[13px] font-medium text-ink">{hovered.name}</p>
            {describe && <p className="mt-0.5 text-[11.5px] tabular-nums text-muted">{describe(hovered.node)}</p>}
          </div>
        )}

        <p className="pointer-events-none absolute bottom-3 right-4 hidden text-[10.5px] text-muted-soft sm:block">
          {full ? 'Scroll or pinch to zoom' : 'Pinch or Ctrl/⌘ + scroll to zoom'} · drag to move · click to open
        </p>
      </div>
      {panel && <div className={cn(full && 'min-h-0 overflow-y-auto lg:h-full')}>{panel}</div>}
    </div>
  )

  if (!full) return body
  return createPortal(
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-bg p-2 sm:p-3 lg:overflow-hidden" role="dialog" aria-modal="true" aria-label="Map, full screen">
      <div className="ambient" aria-hidden />
      <div className="relative h-full">{body}</div>
    </div>,
    document.body,
  )
}
