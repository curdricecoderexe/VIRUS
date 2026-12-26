import { useRef } from 'react'
import { Maximize2, Minimize2, Minus, RotateCw, X } from 'lucide-react'
import { cn } from '../../lib/cn'

const EDGES = [
  ['n', 'top-0 left-3 right-3 h-1.5 cursor-ns-resize'],
  ['s', 'bottom-0 left-3 right-3 h-1.5 cursor-ns-resize'],
  ['e', 'right-0 top-3 bottom-3 w-1.5 cursor-ew-resize'],
  ['w', 'left-0 top-3 bottom-3 w-1.5 cursor-ew-resize'],
  ['ne', 'right-0 top-0 h-3 w-3 cursor-nesw-resize'],
  ['nw', 'left-0 top-0 h-3 w-3 cursor-nwse-resize'],
  ['se', 'right-0 bottom-0 h-3.5 w-3.5 cursor-nwse-resize'],
  ['sw', 'left-0 bottom-0 h-3 w-3 cursor-nesw-resize'],
]
const MIN_W = 320
const MIN_H = 220

/**
 * A desktop window. Geometry lives in the parent; this reports drags and
 * resizes through `onRect`, edge-snap targets through `onSnap`, and tells the
 * parent when an interaction starts/ends so iframes stop eating the pointer.
 */
export function Window({ win, app, focused, bounds, mobile, onFocus, onClose, onMinimize, onToggleMax, onRect, onSnap, onInteract, onReload, children }) {
  const drag = useRef(null)
  const max = win.max || mobile
  const rect = max ? { x: bounds.left, y: bounds.top, w: bounds.width, h: bounds.height } : win.snap ? win.snapRect : win

  const start = (e, mode) => {
    if (e.button !== 0 || (max && mode !== 'move')) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    onFocus()
    onInteract(true)
    drag.current = { mode, sx: e.clientX, sy: e.clientY, r: { ...rect }, wasMax: max, moved: false }
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.sx
    const dy = e.clientY - d.sy
    if (!d.moved && Math.abs(dx) + Math.abs(dy) < 4) return
    d.moved = true
    if (d.mode === 'move') {
      let base = d.r
      // Dragging a maximised/snapped window restores it under the cursor.
      if ((d.wasMax || win.snap) && !mobile) {
        const w = win.w
        const ratio = (d.sx - d.r.x) / d.r.w
        base = { x: d.sx - w * ratio, y: d.r.y, w, h: win.h }
        d.r = base
        d.wasMax = false
        onRect({ x: base.x, y: base.y, w: base.w, h: base.h, max: false, snap: null })
        return
      }
      const x = Math.min(bounds.left + bounds.width - 80, Math.max(bounds.left - base.w + 120, base.x + dx))
      const y = Math.min(bounds.top + bounds.height - 40, Math.max(bounds.top, base.y + dy))
      onRect({ x, y })
      const edge = e.clientX <= bounds.left + 6 ? 'left' : e.clientX >= bounds.left + bounds.width - 6 ? 'right' : e.clientY <= bounds.top + 4 ? 'max' : null
      if (edge !== d.edge) onSnap(edge)
      d.edge = edge
    } else {
      const r = { ...d.r }
      if (d.mode.includes('e')) r.w = Math.max(MIN_W, d.r.w + dx)
      if (d.mode.includes('s')) r.h = Math.max(MIN_H, d.r.h + dy)
      if (d.mode.includes('w')) {
        r.w = Math.max(MIN_W, d.r.w - dx)
        r.x = d.r.x + (d.r.w - r.w)
      }
      if (d.mode.includes('n')) {
        r.h = Math.max(MIN_H, d.r.h - dy)
        r.y = Math.max(bounds.top, d.r.y + (d.r.h - r.h))
      }
      onRect({ ...r, snap: null })
    }
  }
  const end = (e) => {
    if (!drag.current) return
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    const { moved, edge } = drag.current
    drag.current = null
    onInteract(false)
    if (moved) onSnap(edge || null, true)
  }

  const Icon = app.icon
  return (
    <section
      role="dialog"
      aria-label={app.name}
      onPointerDownCapture={onFocus}
      className={cn(
        'win absolute flex flex-col overflow-hidden border transition-[box-shadow,border-color,opacity,transform] duration-200',
        max ? 'rounded-none border-transparent' : 'rounded-[14px]',
        focused ? 'border-white/20 shadow-[0_30px_80px_-20px_rgba(0,0,0,.75),0_0_0_1px_rgba(255,255,255,.06)]' : 'border-white/10 shadow-[0_18px_50px_-24px_rgba(0,0,0,.7)]',
        win.min && 'pointer-events-none scale-[.6] opacity-0',
      )}
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, zIndex: win.z }}
    >
      <header
        onPointerDown={(e) => start(e, 'move')}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onDoubleClick={onToggleMax}
        className={cn(
          'flex h-10 shrink-0 touch-none select-none items-center gap-2 px-3 backdrop-blur-2xl',
          focused ? 'bg-[#22252d]/95 text-white' : 'bg-[#1b1d23]/95 text-white/60',
        )}
      >
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md text-white" style={{ background: `linear-gradient(140deg, ${app.tint[0]}, ${app.tint[1]})` }}>
          <Icon size={12} />
        </span>
        <p className="min-w-0 flex-1 truncate text-center text-[12.5px] font-medium">{app.name}</p>
        <div className="flex items-center gap-1.5" onPointerDown={(e) => e.stopPropagation()}>
          {!app.native && (
            <button type="button" onClick={onReload} aria-label="Reload" className="grid h-6 w-6 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
              <RotateCw size={12} />
            </button>
          )}
          <button type="button" onClick={onMinimize} aria-label="Minimize" className="grid h-6 w-6 place-items-center rounded-full bg-white/10 hover:bg-white/20">
            <Minus size={12} />
          </button>
          {!mobile && (
            <button type="button" onClick={onToggleMax} aria-label={max ? 'Restore' : 'Maximize'} className="grid h-6 w-6 place-items-center rounded-full bg-white/10 hover:bg-white/20">
              {max ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-6 w-6 place-items-center rounded-full bg-[#e95420] text-white hover:bg-[#ff6a35]">
            <X size={12} />
          </button>
        </div>
      </header>
      <div className="relative min-h-0 flex-1 bg-[var(--bg)]">
        {children}
        {/* Clicks on an unfocused iframe would never reach us — shield it. */}
        {!focused && <div className="absolute inset-0" onPointerDown={onFocus} />}
      </div>
      {!max &&
        EDGES.map(([mode, cls]) => (
          <div key={mode} className={cn('absolute z-10 touch-none', cls)} onPointerDown={(e) => start(e, mode)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} />
        ))}
    </section>
  )
}
