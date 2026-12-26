import { forwardRef, useId } from 'react'
import { cn } from '../../lib/cn'

export const Input = forwardRef(function Input(
  { label, error, hint, className, id, ...props },
  ref,
) {
  const autoId = useId()
  const inputId = id || autoId
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-[13px] font-medium text-ink-soft">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={cn(
          'h-10 rounded-xl border bg-surface-strong/60 px-3.5 text-sm text-ink backdrop-blur-sm',
          'placeholder:text-muted-soft outline-none transition-colors',
          'focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]',
          error ? 'border-danger' : 'border-hairline-strong',
          className,
        )}
        aria-invalid={!!error}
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
