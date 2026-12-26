import { forwardRef, useId } from 'react'
import { cn } from '../../lib/cn'

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, className, id, rows = 4, ...props },
  ref,
) {
  const autoId = useId()
  const fieldId = id || autoId
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={fieldId} className="text-[13px] font-medium text-ink-soft">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        className={cn(
          'rounded-xl border bg-surface-strong/60 px-3.5 py-2.5 text-sm text-ink backdrop-blur-sm',
          'placeholder:text-muted-soft outline-none transition-colors resize-y',
          'focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]',
          error ? 'border-danger' : 'border-hairline-strong',
          className,
        )}
        {...props}
      />
      {error ? (
        <span className="text-xs text-danger">{error}</span>
      ) : hint ? (
        <span className="text-xs text-muted">{hint}</span>
      ) : null}
    </div>
  )
})
