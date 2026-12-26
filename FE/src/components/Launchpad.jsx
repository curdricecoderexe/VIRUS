import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import { NAV } from '../lib/nav'
import { cn } from '../lib/cn'

/** Per-section tile tint — a soft two-stop gradient, iCloud-launcher style. */
const TINTS = {
  '/': ['#4f8cff', '#6ea0ff'],
  '/portfolio': ['#a978ff', '#c9a3ff'],
  '/projects': ['#37c26b', '#5fd98c'],
  '/tasks': ['#47c2ff', '#7ad4ff'],
  '/consistency': ['#e0a13a', '#efc06b'],
  '/notes': ['#f27bb4', '#f7a3cc'],
  '/files': ['#8b90f5', '#adb1f9'],
  '/calendar': ['#ef6b6b', '#f59a9a'],
  '/reminders': ['#f2994a', '#f7b26b'],
  '/finance': ['#37c26b', '#37b0c2'],
  '/calls': ['#5fb0ff', '#8ac6ff'],
  '/bookmarks': ['#f2a35b', '#f7c08c'],
  '/prompts': ['#b07bff', '#cba3ff'],
  '/agents': ['#6ea0ff', '#a0c0ff'],
  '/analytics': ['#4fd0b0', '#7addc7'],
  '/integrations': ['#5f9ea0', '#7fb8ba'],
  '/activity': ['#8b909a', '#adb2ba'],
  '/settings': ['#7a808a', '#9aa0aa'],
}

/**
 * A full-screen "Launchpad" — an iCloud / macOS-style app grid over a frosted
 * blur of the current page. Toggled from the Topbar; closes on ESC, backdrop
 * click, or picking an app.
 */
export function Launchpad({ onClose }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const apps = useMemo(() => {
    const term = q.trim().toLowerCase()
    return NAV.filter((n) => !term || n.label.toLowerCase().includes(term))
  }, [q])

  const go = (to) => {
    navigate(to)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col items-center overflow-y-auto bg-bg/70 px-6 py-10 backdrop-blur-2xl"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <button
        onClick={onClose}
        className="absolute right-5 top-5 rounded-full p-2 text-muted hover:bg-surface-hover hover:text-ink"
        aria-label="Close"
      >
        <X size={20} />
      </button>

      <input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && apps[0]) go(apps[0].to)
        }}
        placeholder="Search apps"
        className="mt-4 h-10 w-full max-w-xs rounded-full border border-hairline-strong bg-bg-elevated/80 px-4 text-center text-sm text-ink outline-none focus-visible:border-accent"
      />

      <div className="mt-12 grid w-full max-w-3xl grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-4 md:grid-cols-5">
        {apps.map(({ to, label, icon: Icon }) => {
          const [a, b] = TINTS[to] || ['#4f8cff', '#6ea0ff']
          return (
            <button
              key={to}
              onClick={() => go(to)}
              className="group flex flex-col items-center gap-2"
            >
              <span
                className={cn(
                  'grid h-16 w-16 place-items-center rounded-[1.15rem] text-white shadow-[0_8px_24px_rgba(0,0,0,0.28)]',
                  'transition-transform duration-150 group-hover:-translate-y-1 group-hover:scale-[1.06] group-active:scale-95',
                )}
                style={{ background: `linear-gradient(150deg, ${a}, ${b})` }}
              >
                <Icon size={26} strokeWidth={2} />
              </span>
              <span className="text-center text-[12px] font-medium text-ink-soft">{label}</span>
            </button>
          )
        })}
      </div>

      {apps.length === 0 && (
        <p className="mt-16 text-[13px] text-muted-soft">No app matches “{q}”.</p>
      )}
    </div>
  )
}
