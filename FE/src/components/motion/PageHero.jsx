import { useContext, useLayoutEffect, useRef, useState } from 'react'
import { SceneContext } from '../../context/SceneContext'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import { photo } from '../../lib/images'
import { cn } from '../../lib/cn'

/**
 * Photo banner that opens every page: a slow Ken Burns zoom, the title rising
 * word by word, scroll parallax and a gentle pointer drift on the photo.
 */
export function PageHero({ page, eyebrow, title, accent, subtitle, actions, children, compact, className }) {
  const root = useRef(null)
  const img = useRef(null)
  const [failed, setFailed] = useState(false)
  // On pages with a full-screen photo the banner becomes smoked liquid glass.
  const scene = useContext(SceneContext)
  const words = String(title ?? '').split(' ').filter(Boolean)
  const accentWords = String(accent ?? '').split(' ').filter(Boolean)

  useLayoutEffect(() => {
    if (!root.current) return undefined
    const reduce = prefersReducedMotion()
    const ctx = gsap.context(() => {
      if (reduce) return
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
      if (img.current) tl.fromTo(img.current, { scale: 1.22 }, { scale: 1.06, duration: 2.2 }, 0)
      tl.fromTo('[data-hero-word]', { yPercent: 115, rotate: 5, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: 1.1, stagger: 0.07 }, 0.15)
        .fromTo('[data-hero-fade]', { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08 }, 0.35)
        .fromTo('[data-hero-actions] > *', { y: 14, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.8, stagger: 0.06, clearProps: 'opacity,scale' }, 0.45)

      if (img.current) gsap.to(img.current, {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top+=56', end: 'bottom top', scrub: true },
      })

      const noop = () => {}
      const xTo = img.current ? gsap.quickTo(img.current, 'x', { duration: 1.2, ease: 'power3.out' }) : noop
      const yTo = img.current ? gsap.quickTo(img.current, 'y', { duration: 1.2, ease: 'power3.out' }) : noop
      const onMove = (e) => {
        const b = root.current.getBoundingClientRect()
        xTo(((e.clientX - b.left) / b.width - 0.5) * -18)
        yTo(((e.clientY - b.top) / b.height - 0.5) * -12)
      }
      root.current.addEventListener('pointermove', onMove)

      // Magnetic actions: buttons lean toward the pointer and spring back.
      const offs = gsap.utils.toArray('[data-hero-actions] > *').map((el) => {
        const mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' })
        const my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' })
        const move = (e) => {
          const b = el.getBoundingClientRect()
          mx((e.clientX - (b.left + b.width / 2)) * 0.25)
          my((e.clientY - (b.top + b.height / 2)) * 0.35)
        }
        const leave = () => {
          gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' })
        }
        el.addEventListener('pointermove', move)
        el.addEventListener('pointerleave', leave)
        return () => {
          el.removeEventListener('pointermove', move)
          el.removeEventListener('pointerleave', leave)
        }
      })
      return () => {
        root.current?.removeEventListener('pointermove', onMove)
        offs.forEach((off) => off())
      }
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={root}
      data-no-reveal
      className={cn(
        'relative isolate overflow-hidden rounded-[28px] border border-hairline shadow-[var(--shadow)]',
        scene ? 'glass-panel bg-black/25' : 'bg-gradient-to-br from-accent/60 via-[color:var(--tint-2)]/40 to-bg',
        compact ? 'min-h-[170px]' : 'min-h-[220px] sm:min-h-[240px]',
        className,
      )}
    >
      {!failed && !scene && (
        <img
          ref={img}
          src={photo(page)}
          alt=""
          aria-hidden
          onError={() => setFailed(true)}
          onLoad={(e) => e.currentTarget.classList.remove('opacity-0')}
          className="absolute inset-0 -z-10 h-full w-full object-cover opacity-0 transition-opacity duration-700 will-change-transform"
        />
      )}
      <div
        className={cn(
          'absolute inset-0 -z-10 bg-gradient-to-r',
          scene ? 'from-black/45 via-black/15 to-black/0' : 'from-black/80 via-black/45 to-black/0',
        )}
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
      <div className="pointer-events-none absolute -bottom-24 -left-10 -z-10 h-64 w-64 rounded-full bg-accent/40 blur-3xl" />

      <div className="relative flex h-full flex-col justify-end gap-4 p-6 text-white sm:p-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          {eyebrow && (
            <span data-hero-fade className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[.16em] text-white/85 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_10px_var(--accent)]" />
              {eyebrow}
            </span>
          )}
          <h1 className="mt-3 font-display text-[34px] leading-[1.04] text-white sm:text-[44px]" aria-label={[title, accent].filter(Boolean).join(' ')}>
            {words.map((w, i) => (
              <span key={`w${i}`} className="inline-block overflow-hidden pb-1 align-bottom" aria-hidden>
                <span data-hero-word className="inline-block">
                  {w}&nbsp;
                </span>
              </span>
            ))}
            {accentWords.map((w, i) => (
              <span key={`a${i}`} className="inline-block overflow-hidden pb-1 align-bottom" aria-hidden>
                <em data-hero-word className="inline-block text-[color:color-mix(in_srgb,var(--accent)_70%,white)]">
                  {w}
                  {i < accentWords.length - 1 ? '\u00a0' : ''}
                </em>
              </span>
            ))}
          </h1>
          {subtitle && (
            <p data-hero-fade className="mt-2 max-w-xl text-[14px] leading-relaxed text-white/75">
              {subtitle}
            </p>
          )}
          {children && <div data-hero-fade className="mt-4">{children}</div>}
        </div>
        {actions && (
          <div data-hero-actions className="hero-actions flex flex-wrap items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </section>
  )
}
