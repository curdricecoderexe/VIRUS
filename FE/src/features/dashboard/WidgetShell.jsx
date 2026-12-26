import { GripVertical, Eye, EyeOff, Maximize2, Minimize2 } from 'lucide-react'
import { cn } from '../../lib/cn'

// A stable accent per widget title, so each card has its own tint.
const TINTS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263']
function tintFor(title = '') {
  let h = 0
  for (const c of String(title)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return TINTS[h % TINTS.length]
}

/**
 * Chrome around every dashboard widget: title, phase tag, and — in customize
 * mode — a drag handle, a hide toggle and a width toggle.
 */
export function WidgetShell({
  title,
  phase,
  span = 1,
  customizing = false,
  visible = true,
  dragHandleProps,
  onToggleVisible,
  onToggleSpan,
  children,
}) {
  return (
    <section
      style={{ '--w-tint': tintFor(title) }}
      className={cn(
        'widget-glass glass-panel group flex min-h-[176px] flex-col overflow-hidden rounded-[22px] border bg-surface transition-[opacity,transform,box-shadow] duration-300 hover:-translate-y-0.5',
        customizing ? 'border-hairline-strong' : 'border-hairline',
        customizing && !visible && 'opacity-40',
      )}
    >
      <span aria-hidden className="widget-edge" />
      <header className="relative flex items-center gap-2 px-4 pb-2 pt-3.5">
        {customizing && (
          <button
            {...dragHandleProps}
            className="cursor-grab touch-none rounded p-0.5 text-muted-soft hover:text-ink active:cursor-grabbing"
            aria-label="Drag to reorder"
          >
            <GripVertical size={14} />
          </button>
        )}
        <span className="h-2 w-2 shrink-0 rounded-full shadow-[0_0_10px_var(--w-tint)]" style={{ background: 'var(--w-tint)' }} />
        <h3 className="font-display text-[16.5px] leading-tight text-ink">{title}</h3>
        {phase && (
          <span className="ml-auto font-mono text-[10px] uppercase tracking-wide text-muted-soft">
            phase {phase}
          </span>
        )}
        {customizing && (
          <div className={cn('flex items-center gap-0.5', phase && 'ml-2')}>
            <button
              onClick={onToggleSpan}
              className="rounded p-1 text-muted-soft hover:bg-surface-hover hover:text-ink"
              aria-label={span === 2 ? 'Make narrow' : 'Make wide'}
            >
              {span === 2 ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
            <button
              onClick={onToggleVisible}
              className="rounded p-1 text-muted-soft hover:bg-surface-hover hover:text-ink"
              aria-label={visible ? 'Hide widget' : 'Show widget'}
            >
              {visible ? <Eye size={13} /> : <EyeOff size={13} />}
            </button>
          </div>
        )}
      </header>
      <div className="relative flex flex-1 flex-col px-4 pb-4 pt-1">{children}</div>
    </section>
  )
}

/** Consistent states used by widget renderers. */
export function WidgetEmpty({ children = 'Nothing here yet' }) {
  return (
    <div className="flex flex-1 items-center justify-center py-6 text-center text-[13px] text-muted">
      {children}
    </div>
  )
}

export function WidgetPending({ phase }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-1 py-6 text-center">
      <p className="text-[13px] text-muted-soft">Connects when this module ships</p>
      <p className="font-mono text-[11px] text-muted-soft/70">roadmap phase {phase}</p>
    </div>
  )
}

export function WidgetSkeleton() {
  return (
    <div className="flex-1 space-y-2 py-1">
      <div className="h-3 w-1/2 animate-pulse rounded bg-surface-strong" />
      <div className="h-3 w-3/4 animate-pulse rounded bg-surface-strong" />
      <div className="h-3 w-2/3 animate-pulse rounded bg-surface-strong" />
    </div>
  )
}

export function Stat({ label, value, tone = 'ink' }) {
  const toneClass = {
    ink: 'text-ink',
    success: 'text-success',
    danger: 'text-danger',
    accent: 'text-accent',
  }[tone]
  return (
    <div>
      <div className={cn('font-display text-[28px] leading-none tabular-nums', toneClass)}>{value}</div>
      <div className="mt-1.5 text-[11px] font-medium uppercase tracking-[.1em] text-muted">{label}</div>
    </div>
  )
}
