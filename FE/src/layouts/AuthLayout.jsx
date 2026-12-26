import { useLayoutEffect, useRef } from 'react'
import { Outlet } from 'react-router-dom'
import { gsap, prefersReducedMotion } from '../lib/motion'
import { photo } from '../lib/images'

const LINES = ['Your life,', 'one calm', 'place.']

export function AuthLayout() {
  const root = useRef(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
      tl.fromTo('[data-auth-photo]', { scale: 1.25 }, { scale: 1.05, duration: 2.6 }, 0)
        .fromTo('[data-auth-line]', { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.2, stagger: 0.12 }, 0.2)
        .fromTo('[data-auth-fade]', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.1 }, 0.5)
        .fromTo('[data-auth-card]', { y: 30, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 1.1, clearProps: 'transform' }, 0.25)
      gsap.to('[data-auth-photo]', { scale: 1.12, duration: 18, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2.6 })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={root} className="relative grid min-h-dvh bg-bg lg:grid-cols-[1.1fr_1fr]">
      <div className="ambient" aria-hidden />

      <aside className="relative hidden overflow-hidden lg:block">
        <img
          data-auth-photo
          src={photo('login', 1400, 1600)}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover"
          onError={(e) => (e.currentTarget.style.display = 'none')}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-accent/50 via-[color:var(--tint-2)]/30 to-black/30" style={{ zIndex: -1 }} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div data-auth-fade className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 font-bold backdrop-blur-md">P</div>
            <span className="font-display text-[20px]">
              Personal<em>OS</em>
            </span>
          </div>
          <div>
            <h2 className="font-display text-[64px] leading-[0.98] text-white">
              {LINES.map((l, i) => (
                <span key={l} className="block overflow-hidden pb-1">
                  <span data-auth-line className="block">
                    {i === 1 ? (
                      <>
                        one <em className="text-[color:color-mix(in_srgb,var(--accent)_60%,white)]">calm</em>
                      </>
                    ) : (
                      l
                    )}
                  </span>
                </span>
              ))}
            </h2>
            <p data-auth-fade className="mt-5 max-w-md text-[15px] leading-relaxed text-white/75">
              Goals, habits, study, money, notes and the people you care about, all in one place that feels good to open.
            </p>
            <div data-auth-fade className="mt-8 flex gap-6 text-[12px] text-white/65">
              <span>🌸 Habits that bloom</span>
              <span>☀️ A score for your day</span>
              <span>🪐 Your data as a galaxy</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="relative z-[1] grid place-items-center px-4 py-10">
        <div data-auth-card className="glass-panel w-full max-w-sm rounded-[28px] border border-hairline bg-surface p-7">
          <div className="mb-7 flex items-center gap-2.5 lg:hidden">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-sm font-bold text-accent-contrast">P</div>
            <div className="font-display text-[18px] text-ink">
              Personal<em className="text-accent">OS</em>
            </div>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
