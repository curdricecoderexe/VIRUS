import { useEffect, useRef, useState } from 'react'
import { Palette, Sun, Moon, Monitor, Check } from 'lucide-react'
import { PALETTES, useTheme } from '../context/ThemeContext'
import { Switch } from './ui/Switch'
import { cn } from '../lib/cn'

const MODES = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'Auto', icon: Monitor },
]

/** Topbar popover: colour theme, light/dark, glass. Changes apply instantly. */
export function ThemePicker() {
  const { palette, setPalette, preference, setPreference, glass, setGlass } = useTheme()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Colour theme"
        aria-expanded={open}
        className="grid h-9 w-9 place-items-center rounded-md text-ink-soft hover:bg-surface-hover hover:text-ink"
      >
        <Palette size={16} />
      </button>

      {open && (
        <div className="glass-panel animate-rise absolute right-0 top-11 z-50 w-[300px] rounded-2xl border border-hairline-strong bg-[color-mix(in_srgb,var(--bg)_90%,transparent)] p-4 shadow-[var(--shadow)]">
          <p className="font-display text-lg text-ink">
            Colour <em className="text-accent">theme</em>
          </p>
          <p className="mt-0.5 text-[12px] text-muted">The whole app changes as you pick.</p>

          <div className="mt-3 grid grid-cols-5 gap-2.5">
            {PALETTES.map((p) => (
              <button
                key={p.id}
                onClick={() => setPalette(p.id)}
                className="group flex flex-col items-center gap-1"
                aria-label={`${p.label} theme`}
                aria-pressed={palette === p.id}
              >
                <span
                  className={cn(
                    'relative grid h-10 w-10 place-items-center rounded-full shadow-[inset_0_-6px_12px_rgba(0,0,0,.18),inset_0_4px_8px_rgba(255,255,255,.55)] transition-transform group-hover:scale-105',
                    palette === p.id && 'ring-2 ring-accent ring-offset-2 ring-offset-[color:var(--bg-elevated)]',
                  )}
                  style={{ background: `radial-gradient(circle at 35% 30%, ${p.swatch[0]}, ${p.swatch[1]})` }}
                >
                  {palette === p.id && <Check size={14} className="text-black/60" />}
                </span>
                <span className="text-[10.5px] text-muted">{p.label}</span>
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-surface-strong p-1">
            {MODES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setPreference(id)}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[12px] font-medium transition-colors',
                  preference === id ? 'bg-bg-elevated text-ink shadow-sm' : 'text-muted hover:text-ink',
                )}
              >
                <Icon size={13} /> {label}
              </button>
            ))}
          </div>

          <div className="mt-3 px-1">
            <Switch
              checked={glass}
              onChange={setGlass}
              label="Glass"
              description="Frosted panels over a soft backdrop"
            />
          </div>
        </div>
      )}
    </div>
  )
}
