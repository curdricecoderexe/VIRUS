import { useId } from 'react'
import { cn } from '../../lib/cn'

export function Switch({ checked, onChange, label, description, disabled }) {
  const id = useId()
  return (
    <label
      htmlFor={id}
      className={cn(
        'flex items-center gap-3',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
      )}
    >
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 rounded-full p-0 transition-colors outline-none',
          'focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]',
          // Off state gets an inset hairline so the track stays visible on dark cards.
          checked ? 'bg-accent' : 'bg-surface-strong ring-1 ring-inset ring-hairline-strong',
        )}
      >
        {/* Pin the knob to the left edge: an absolute child with no `left` sits at the
            button's centred static position and overflows the track. 2px inset each side. */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200',
            checked ? 'translate-x-4' : 'translate-x-0',
          )}
        />
      </button>
      {(label || description) && (
        <span className="min-w-0">
          {label && <span className="block text-[13px] text-ink">{label}</span>}
          {description && (
            <span className="block text-[12px] text-muted">{description}</span>
          )}
        </span>
      )}
    </label>
  )
}
