import { cn } from '../../lib/cn'

/** Frosted card used across Today / Life: serif title, optional eyebrow + action. */
export function Panel({ title, eyebrow, action, className, bodyClassName, children, style }) {
  return (
    <section
      style={style}
      className={cn(
        'glass-panel relative h-full overflow-hidden rounded-[22px] border border-hairline bg-surface',
        className,
      )}
    >
      {(title || eyebrow || action) && (
        <header className="flex items-start justify-between gap-3 px-5 pt-4">
          <div className="min-w-0">
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            {title && <h3 className="font-display text-[19px] leading-tight text-ink">{title}</h3>}
          </div>
          {action}
        </header>
      )}
      <div className={cn('px-5 pb-5 pt-3', bodyClassName)}>{children}</div>
    </section>
  )
}

/** Circular progress ring. `value` 0–1. */
export function Ring({ value, size = 120, stroke = 10, color = 'var(--accent)', track = 'var(--surface-strong)', children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value || 0))
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(.2,.7,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}
