import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { gsap, prefersReducedMotion } from '../lib/motion'
import { photo } from '../lib/images'

export function NotFound() {
  const root = useRef(null)
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-nf-photo]', { scale: 1.2 }, { scale: 1.04, duration: 2.4, ease: 'expo.out' })
      gsap.fromTo('[data-nf-digit]', { yPercent: 120, rotate: 8, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: 1.2, stagger: 0.1, ease: 'expo.out', delay: 0.15 })
      gsap.fromTo('[data-nf-fade]', { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.1, ease: 'expo.out', delay: 0.5 })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={root} className="relative grid min-h-dvh place-items-center overflow-hidden bg-bg text-center">
      <img data-nf-photo src={photo('notfound', 1800, 1100)} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/70" />
      <div className="relative space-y-4 px-6 text-white">
        <div className="flex justify-center font-display text-[120px] leading-none">
          {['4', '0', '4'].map((d, i) => (
            <span key={i} className="inline-block overflow-hidden">
              <span data-nf-digit className={i === 1 ? 'inline-block italic text-[color:color-mix(in_srgb,var(--accent)_65%,white)]' : 'inline-block'}>
                {d}
              </span>
            </span>
          ))}
        </div>
        <p data-nf-fade className="font-display text-[22px] italic text-white/85">
          A quiet place, but not the one you were looking for.
        </p>
        <div data-nf-fade>
          <Button as={Link} to="/" size="md">
            Back to dashboard
          </Button>
        </div>
      </div>
    </div>
  )
}
