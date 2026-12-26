import { cn } from '../../lib/cn'

export function Spinner({ className, label = 'Loading' }) {
  return (
    <span
      role="status"
      aria-label={label}
      className={cn(
        'inline-block h-5 w-5 animate-spin rounded-full border-2 border-muted-soft border-t-accent',
        className,
      )}
    />
  )
}

export function FullPageSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center bg-bg">
      <Spinner className="h-7 w-7" />
    </div>
  )
}
