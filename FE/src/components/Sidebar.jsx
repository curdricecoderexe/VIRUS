import { useLayoutEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { gsap, prefersReducedMotion } from '../lib/motion'
import { cn } from '../lib/cn'
import { NAV, NAV_SECTIONS } from '../lib/nav'
import { dailyPhoto } from '../lib/images'

const GROUPS = NAV_SECTIONS.map((section) => ({
  section,
  items: NAV.filter((n) => (n.section || 'System') === section),
})).filter((g) => g.items.length)

export function Sidebar({ open, onNavigate }) {
  const navRef = useRef(null)
  useLayoutEffect(() => {
    if (!navRef.current || prefersReducedMotion()) return undefined
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-nav-item]', { x: -16, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, stagger: 0.025, ease: 'expo.out', delay: 0.1, clearProps: 'transform,opacity' })
    }, navRef)
    return () => ctx.revert()
  }, [])

  return (
    <aside
      className={cn(
        'glass-panel fixed inset-y-0 left-0 z-40 flex w-[var(--sidebar-w)] flex-col border-r border-hairline bg-bg-elevated',
        'transition-transform duration-200 lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}
    >
      <div className="flex h-[var(--topbar-h)] items-center gap-2.5 border-b border-hairline px-4">
        <div className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-accent to-[color:var(--tint-2)] text-[13px] font-bold text-accent-contrast shadow-[0_4px_14px_var(--accent-subtle)]">
          P
        </div>
        <span className="font-display text-[17px] text-ink">
          Personal<em className="text-accent">OS</em>
        </span>
      </div>

      <nav ref={navRef} className="flex-1 overflow-y-auto px-2.5 py-3">
        {GROUPS.map(({ section, items }) => (
          <div key={section} className="mb-3">
            <p data-nav-item className="eyebrow px-3 pb-1.5 pt-1 !text-[9.5px] !text-muted-soft">{section}</p>
            {items.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                data-nav-item
                end={to === '/'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'group relative mb-0.5 flex items-center gap-3 rounded-xl px-3 py-[7px] text-[13px] font-medium transition-all',
                    isActive
                      ? 'bg-accent-subtle text-ink shadow-[inset_0_0_0_1px_var(--accent-subtle)]'
                      : 'text-muted hover:bg-surface-hover hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-accent" />
                    )}
                    <Icon
                      size={16}
                      className={isActive ? 'text-accent' : 'text-muted-soft group-hover:text-ink-soft'}
                    />
                    {label}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <NavLink
        to="/today"
        onClick={onNavigate}
        className="group relative mx-3 mb-3 block h-20 shrink-0 overflow-hidden rounded-2xl border border-hairline"
        title="Photo of the day"
      >
        <img
          src={dailyPhoto(undefined, 480, 200)}
          alt=""
          aria-hidden
          loading="lazy"
          onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
          className="h-full w-full object-cover transition-transform duration-[1.5s] group-hover:scale-110"
        />
        <span className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
        <span className="absolute bottom-2 left-3 text-white">
          <span className="block text-[9.5px] font-semibold uppercase tracking-[.16em] text-white/70">Today&apos;s view</span>
          <span className="font-display text-[14px]">Plan your day →</span>
        </span>
      </NavLink>

      <div className="border-t border-hairline px-4 py-3 text-[11px] text-muted-soft">
        v0.2.0 · make it yours
      </div>
    </aside>
  )
}
