import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Orbit, Sparkles, RotateCcw, Pause, Play } from 'lucide-react'
import { useGalaxy } from '../features/life/hooks'
import { useAssistantUI } from '../features/assistant/hooks'
import { useTheme } from '../context/ThemeContext'
import { Spinner } from '../components/ui/Spinner'
import { cn } from '../lib/cn'

const COLORS = ['#8ab4f8', '#f6b97b', '#7dd3c0', '#c4a1ff', '#ef6b8a', '#ffd36b', '#5eead4', '#f59e8b', '#a5b4fc', '#86efac']
const ITEM_ROUTES = { notes: '/notes/', projects: '/projects/', prompts: '/prompts/' }
const GOLDEN = Math.PI * (3 - Math.sqrt(5))

// Deterministic jitter so the galaxy looks the same on every visit.
function rng(seed) {
  let s = seed % 2147483647 || 1
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** Lay clusters on a tilted disc; each item is a star in its cluster's spiral. */
function buildStars(clusters) {
  const stars = []
  const centers = []
  const n = clusters.length
  clusters.forEach((c, ci) => {
    const a = (ci / n) * Math.PI * 2
    const ring = ci % 2 ? 270 : 200
    const cx = Math.cos(a) * ring
    const cz = Math.sin(a) * ring
    const spread = 34 + Math.min(70, Math.sqrt(c.count + 1) * 9)
    const color = COLORS[ci % COLORS.length]
    centers.push({ ...c, x: cx, y: 0, z: cz, color, spread })
    const rand = rng(ci * 997 + 13)
    c.items.forEach((item, j) => {
      const t = Math.sqrt((j + 0.5) / Math.max(c.items.length, 1))
      const ang = j * GOLDEN
      stars.push({
        x: cx + Math.cos(ang) * t * spread,
        y: (rand() - 0.5) * 14,
        z: cz + Math.sin(ang) * t * spread,
        r: 1.6 + rand() * 1.4,
        color,
        cluster: ci,
        item,
      })
    })
    // Dust: purely decorative, scaled by how much lives in the cluster.
    const dust = 30 + Math.min(260, c.count * 3)
    for (let k = 0; k < dust; k += 1) {
      const t = Math.sqrt(rand())
      const ang = rand() * Math.PI * 2
      stars.push({
        x: cx + Math.cos(ang) * t * spread * 1.25,
        y: (rand() - 0.5) * 18,
        z: cz + Math.sin(ang) * t * spread * 1.25,
        r: 0.5 + rand() * 0.9,
        color,
        cluster: ci,
      })
    }
  })
  // The galactic disc between clusters.
  const rand = rng(4242)
  for (let k = 0; k < 900; k += 1) {
    const t = 40 + rand() * 330
    const ang = rand() * Math.PI * 2 + t * 0.012
    stars.push({ x: Math.cos(ang) * t, y: (rand() - 0.5) * 10, z: Math.sin(ang) * t, r: 0.4 + rand() * 0.7, color: '#ffffff', faint: true })
  }
  return { stars, centers }
}

export function Galaxy() {
  const { data, isLoading } = useGalaxy()
  const navigate = useNavigate()
  const openAssistant = useAssistantUI((s) => s.openAssistant)
  const { palette, mode } = useTheme()
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const view = useRef({ yaw: 0.6, tilt: 0.95, zoom: 1, drag: null, hover: null, hoverCluster: null, auto: true })
  const screen = useRef({ centers: [], stars: [] })
  const [tip, setTip] = useState(null)
  const [auto, setAuto] = useState(true)
  const [focus, setFocus] = useState(null)

  const clusters = useMemo(() => data?.clusters || [], [data])
  const built = useMemo(() => buildStars(clusters), [clusters])
  const total = clusters.reduce((s, c) => s + c.count, 0)

  useEffect(() => {
    view.current.auto = auto
  }, [auto])
  useEffect(() => {
    view.current.focus = focus
  }, [focus])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const ctx = canvas.getContext('2d')
    const css = getComputedStyle(document.documentElement)
    const accent = css.getPropertyValue('--accent').trim() || '#4f8cff'
    const tint2 = css.getPropertyValue('--tint-2').trim() || '#9b7bff'
    let w = 0
    let h = 0
    let raf = 0
    let last = performance.now()

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = wrap.clientWidth
      h = wrap.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    // Non-passive so zooming doesn't also scroll the page.
    const onWheel = (e) => {
      e.preventDefault()
      const v = view.current
      v.zoom = Math.max(0.5, Math.min(2.6, v.zoom * (e.deltaY > 0 ? 0.92 : 1.08)))
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })

    const project = (x, y, z) => {
      const v = view.current
      const cy = Math.cos(v.yaw)
      const sy = Math.sin(v.yaw)
      const x1 = x * cy - z * sy
      const z1 = x * sy + z * cy
      const ct = Math.cos(v.tilt)
      const st = Math.sin(v.tilt)
      const y2 = y * ct - z1 * st
      const z2 = y * st + z1 * ct
      const f = 900
      const s = (f / (f + z2)) * v.zoom * Math.min(w, h * 1.4) / 820
      return { x: w / 2 + x1 * s, y: h / 2 + y2 * s + 20, s, z: z2 }
    }

    const frame = (t) => {
      const dt = Math.min(64, t - last)
      last = t
      const v = view.current
      if (v.auto && !v.drag) v.yaw += dt * 0.00006

      ctx.clearRect(0, 0, w, h)
      // nebula
      const g = ctx.createRadialGradient(w / 2, h / 2 + 20, 10, w / 2, h / 2, Math.max(w, h) * 0.6)
      g.addColorStop(0, `${accent}33`)
      g.addColorStop(0.45, `${tint2}14`)
      g.addColorStop(1, 'transparent')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)

      // orbit rings
      ctx.lineWidth = 1
      for (const ring of [120, 200, 270, 360]) {
        ctx.beginPath()
        for (let k = 0; k <= 96; k += 1) {
          const a = (k / 96) * Math.PI * 2
          const p = project(Math.cos(a) * ring, 0, Math.sin(a) * ring)
          if (k === 0) ctx.moveTo(p.x, p.y)
          else ctx.lineTo(p.x, p.y)
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.09)'
        ctx.setLineDash(ring === 360 ? [2, 6] : [])
        ctx.stroke()
      }
      ctx.setLineDash([])

      // stars
      const out = []
      for (const s of built.stars) {
        const p = project(s.x, s.y, s.z)
        const depth = Math.max(0.25, Math.min(1, 1 - p.z / 900))
        const dim = v.focus != null && s.cluster !== v.focus ? 0.18 : 1
        const hovered = v.hover === s
        ctx.globalAlpha = (s.faint ? 0.35 : 0.85) * depth * dim
        ctx.fillStyle = s.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, Math.max(0.4, s.r * p.s * (hovered ? 2.4 : 1)), 0, Math.PI * 2)
        ctx.fill()
        if (s.item) out.push({ s, x: p.x, y: p.y })
      }
      ctx.globalAlpha = 1

      // core
      const core = project(0, 0, 0)
      const cg = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, 70 * core.s)
      cg.addColorStop(0, 'rgba(255,255,255,0.9)')
      cg.addColorStop(0.2, `${accent}aa`)
      cg.addColorStop(1, 'transparent')
      ctx.fillStyle = cg
      ctx.beginPath()
      ctx.arc(core.x, core.y, 70 * core.s, 0, Math.PI * 2)
      ctx.fill()

      // cluster labels
      const centers = []
      ctx.font = '600 12px Inter, system-ui, sans-serif'
      for (const c of built.centers) {
        const p = project(c.x, -c.spread * 0.35 - 14, c.z)
        const label = `${c.label}`
        const count = `${c.count}`
        const tw = ctx.measureText(label).width
        ctx.font = '500 11px Inter, system-ui, sans-serif'
        const cw = ctx.measureText(count).width
        ctx.font = '600 12px Inter, system-ui, sans-serif'
        const bw = tw + cw + 34
        const bx = p.x - bw / 2
        const by = p.y - 13
        const hot = v.hoverCluster === c.key || v.focus === built.centers.indexOf(c)
        ctx.globalAlpha = Math.max(0.45, Math.min(1, 1 - p.z / 700))
        ctx.fillStyle = hot ? 'rgba(255,255,255,0.95)' : 'rgba(12,14,24,0.72)'
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'
        ctx.beginPath()
        ctx.roundRect(bx, by, bw, 26, 13)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = c.color
        ctx.beginPath()
        ctx.arc(bx + 12, by + 13, 3.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = hot ? '#111' : '#fff'
        ctx.fillText(label, bx + 21, by + 17)
        ctx.font = '500 11px Inter, system-ui, sans-serif'
        ctx.fillStyle = hot ? '#555' : 'rgba(255,255,255,0.6)'
        ctx.fillText(count, bx + 25 + tw, by + 17)
        ctx.font = '600 12px Inter, system-ui, sans-serif'
        ctx.globalAlpha = 1
        centers.push({ key: c.key, to: c.to, idx: built.centers.indexOf(c), x: bx, y: by, w: bw, h: 26 })
      }
      screen.current = { centers, stars: out }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('wheel', onWheel)
    }
  }, [built, palette, mode])

  const hitTest = (e) => {
    const box = canvasRef.current.getBoundingClientRect()
    const x = e.clientX - box.left
    const y = e.clientY - box.top
    const label = screen.current.centers.find((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h)
    let star = null
    let best = 9 * 9
    for (const s of screen.current.stars) {
      const d = (s.x - x) ** 2 + (s.y - y) ** 2
      if (d < best) {
        best = d
        star = s
      }
    }
    return { x, y, label, star }
  }

  const onPointerDown = (e) => {
    view.current.drag = { x: e.clientX, y: e.clientY, yaw: view.current.yaw, tilt: view.current.tilt, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e) => {
    const v = view.current
    if (v.drag) {
      const dx = e.clientX - v.drag.x
      const dy = e.clientY - v.drag.y
      if (Math.abs(dx) + Math.abs(dy) > 3) v.drag.moved = true
      v.yaw = v.drag.yaw + dx * 0.006
      v.tilt = Math.max(0.15, Math.min(1.45, v.drag.tilt + dy * 0.004))
      return
    }
    const { x, y, label, star } = hitTest(e)
    v.hoverCluster = label?.key || null
    v.hover = star?.s || null
    if (star && !label) {
      const c = clusters[star.s.cluster]
      setTip({ x, y, title: star.s.item.title, cluster: c.label, color: star.s.color })
    } else setTip(null)
    e.currentTarget.style.cursor = label || star ? 'pointer' : 'grab'
  }
  const onPointerUp = (e) => {
    const drag = view.current.drag
    view.current.drag = null
    if (drag?.moved) return
    const { label, star } = hitTest(e)
    if (label) {
      setFocus((f) => (f === label.idx ? null : label.idx))
      return
    }
    if (star) {
      const c = clusters[star.s.cluster]
      const base = ITEM_ROUTES[c.key]
      navigate(base ? `${base}${star.s.item.id}` : c.to)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Your second brain</p>
          <h1 className="font-display text-[34px] leading-tight text-ink">
            The <em className="text-accent">galaxy</em> of you
          </h1>
          <p className="text-[13px] text-muted">
            {total.toLocaleString('en-IN')} things across {clusters.length} worlds. Drag to orbit, scroll to zoom, tap a star to open it.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setAuto((a) => !a)} className="glass-panel flex h-9 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 text-[12.5px] text-ink-soft hover:text-ink">
            {auto ? <Pause size={13} /> : <Play size={13} />} {auto ? 'Pause' : 'Drift'}
          </button>
          <button
            onClick={() => {
              Object.assign(view.current, { yaw: 0.6, tilt: 0.95, zoom: 1 })
              setFocus(null)
            }}
            className="glass-panel flex h-9 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 text-[12.5px] text-ink-soft hover:text-ink"
          >
            <RotateCcw size={13} /> Reset view
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_240px]">
        <div
          ref={wrapRef}
          className="relative h-[620px] overflow-hidden rounded-[28px] border border-hairline bg-[radial-gradient(ellipse_at_center,#141a3a_0%,#070914_70%)] shadow-[var(--shadow)]"
        >
          {isLoading ? (
            <div className="grid h-full place-items-center">
              <Spinner />
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              className="absolute inset-0 touch-none"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerLeave={() => {
                view.current.hover = null
                view.current.hoverCluster = null
                setTip(null)
              }}
              aria-label="Galaxy of your data"
              role="img"
            />
          )}
          {tip && (
            <div
              className="pointer-events-none absolute z-10 max-w-[260px] -translate-x-1/2 -translate-y-[130%] rounded-xl border border-white/15 bg-black/75 px-3 py-2 text-[12px] text-white backdrop-blur"
              style={{ left: tip.x, top: tip.y }}
            >
              <span className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider text-white/60">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: tip.color }} /> {tip.cluster}
              </span>
              <span className="mt-0.5 block truncate">{tip.title}</span>
            </div>
          )}
          <button
            onClick={() => openAssistant('Look across everything I have and tell me what deserves my attention this week')}
            className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[13px] font-medium text-white backdrop-blur-md transition hover:bg-white/20"
          >
            <Sparkles size={14} /> Ask your galaxy
          </button>
        </div>

        <aside className="glass-panel h-fit rounded-[22px] border border-hairline bg-surface p-3">
          <p className="eyebrow px-2 pb-2 pt-1">Worlds</p>
          <ul className="space-y-0.5">
            {clusters.map((c, i) => (
              <li key={c.key}>
                <button
                  onClick={() => setFocus(focus === i ? null : i)}
                  onDoubleClick={() => navigate(c.to)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors',
                    focus === i ? 'bg-accent-subtle text-ink' : 'text-ink-soft hover:bg-surface-hover',
                  )}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length], boxShadow: `0 0 10px ${COLORS[i % COLORS.length]}` }} />
                  <span className="flex-1">{c.label}</span>
                  <span className="tabular-nums text-muted">{c.count}</span>
                </button>
              </li>
            ))}
          </ul>
          {focus != null && clusters[focus] && (
            <button
              onClick={() => navigate(clusters[focus].to)}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-2 text-[12.5px] font-semibold text-accent-contrast"
            >
              <Orbit size={13} /> Open {clusters[focus].label}
            </button>
          )}
        </aside>
      </div>
    </div>
  )
}
