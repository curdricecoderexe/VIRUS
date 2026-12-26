import { cn } from '../../lib/cn'

const VARIANTS = {
  primary:
    'bg-gradient-to-b from-accent-hover to-accent text-accent-contrast shadow-[0_8px_24px_-10px_var(--accent),inset_0_1px_0_rgba(255,255,255,.25)] hover:brightness-110 disabled:opacity-50',
  secondary:
    'bg-surface-strong/80 text-ink hover:bg-surface-hover border border-hairline-strong backdrop-blur-md',
  ghost: 'text-ink-soft hover:text-ink hover:bg-surface-hover',
  danger: 'bg-danger text-white hover:opacity-90',
  link: 'text-accent hover:underline px-0 h-auto',
}

const SIZES = {
  sm: 'h-8 px-3 text-[13px]',
  md: 'h-9 px-4 text-sm',
  lg: 'h-10 px-5 text-sm',
  icon: 'h-9 w-9',
}

export function Button({
  as: Comp = 'button',
  variant = 'primary',
  size = 'md',
  className,
  loading = false,
  disabled,
  children,
  ...props
}) {
  return (
    <Comp
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium',
        'transition-all duration-200 outline-none active:scale-[.97] focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]',
        'disabled:cursor-not-allowed',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </Comp>
  )
}
