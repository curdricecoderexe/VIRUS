import { Heart, Star } from 'lucide-react'
import { cn } from '../../lib/cn'
import { VISIBILITY } from './util'


export function VisibilityIcon({ value, size = 12, className }) {
  const v = VISIBILITY.find((x) => x.value === value) || VISIBILITY[0]
  const Icon = v.icon
  return (
    <span title={`Visible to: ${v.label}`} className={cn('inline-flex items-center gap-1 text-muted', className)}>
      <Icon size={size} />
    </span>
  )
}

/** Read-only or clickable 0–5 stars (half steps when read-only). */
export function Stars({ value = 0, onChange, size = 13, className }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-label={`${value} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = value >= n ? 1 : value >= n - 0.5 ? 0.5 : 0
        const star = (
          <span className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} className="absolute inset-0 text-muted-soft" />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star size={size} className="fill-[#f2b705] text-[#f2b705]" />
              </span>
            )}
          </span>
        )
        return onChange ? (
          <button key={n} type="button" onClick={(e) => { e.stopPropagation(); onChange(value === n ? 0 : n) }} aria-label={`${n} stars`} className="transition-transform hover:scale-125">
            {star}
          </button>
        ) : (
          <span key={n}>{star}</span>
        )
      })}
    </span>
  )
}

export function Chips({ options, value, onChange, className }) {
  return (
    <div className={cn('no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5', className)} role="tablist">
      {options.map((o) => {
        const Icon = o.icon
        const active = value === o.value
        return (
          <button
            key={o.value ?? 'all'}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] transition-all',
              active
                ? 'border-transparent bg-accent text-accent-contrast shadow-[0_6px_18px_-8px_var(--accent)]'
                : 'border-hairline-strong bg-surface-strong/50 text-ink-soft backdrop-blur hover:border-accent/50 hover:text-ink',
            )}
          >
            {Icon && <Icon size={13} />}
            {o.label}
            {typeof o.count === 'number' && <span className={cn('tabular-nums', active ? 'opacity-80' : 'text-muted')}>{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function LikeButton({ liked, count, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={liked}
      className={cn('flex items-center gap-1 rounded-full px-2 py-1 text-[12px] transition-colors', liked ? 'text-[#ee4d6b]' : 'text-muted hover:text-ink')}
    >
      <Heart size={14} className={cn('transition-transform', liked && 'scale-110 fill-current')} />
      <span className="tabular-nums">{count}</span>
    </button>
  )
}

export function Avatar({ name = '?', src, size = 24 }) {
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  return src ? (
    <img src={src} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent to-[#9887ef] font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initials}
    </span>
  )
}

/** Big tab switch used at the top of collection pages. */
export function Segmented({ options, value, onChange }) {
  return (
    <div className="glass-panel inline-flex rounded-2xl border border-hairline bg-surface p-1">
      {options.map((o) => {
        const Icon = o.icon
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              'flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[13px] font-medium transition-all',
              value === o.value ? 'bg-accent text-accent-contrast shadow' : 'text-muted hover:text-ink',
            )}
          >
            {Icon && <Icon size={14} />}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

