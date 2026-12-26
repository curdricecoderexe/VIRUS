import { useEffect } from 'react'
import { gsap, ScrollTrigger, prefersReducedMotion } from '../lib/motion'

const TARGETS = '.glass-panel:not([data-no-reveal]), [data-reveal]'

/**
 * Site-wide motion for the content area:
 *  - every card rises into place as it scrolls into view, in small staggered
 *    batches, including cards that mount later (after data loads);
 *  - the page itself fades up on every route change.
 * Only `main` is touched, so popovers and modals keep their own behaviour.
 */
export function usePageMotion(mainRef, routeKey) {
  useEffect(() => {
    const main = mainRef.current
    if (!main || prefersReducedMotion()) return undefined

    gsap.fromTo(main, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', clearProps: 'transform' })

    const seen = new WeakSet()
    let queue = []
    let flush = 0
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          io.unobserve(e.target)
          queue.push(e.target)
        }
        if (!queue.length || flush) return
        flush = requestAnimationFrame(() => {
          const batch = queue
          queue = []
          flush = 0
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            rotateX: 0,
            duration: 0.9,
            ease: 'expo.out',
            stagger: 0.07,
            clearProps: 'transform,opacity,visibility',
          })
        })
      },
      { rootMargin: '0px 0px -6% 0px' },
    )

    const track = (root) => {
      const els = root.matches?.(TARGETS) ? [root] : []
      root.querySelectorAll?.(TARGETS).forEach((el) => els.push(el))
      for (const el of els) {
        if (seen.has(el) || el.closest('[data-no-reveal]')) continue
        // Nested cards ride along with their parent.
        const parent = el.parentElement?.closest(TARGETS)
        if (parent && main.contains(parent)) continue
        seen.add(el)
        gsap.set(el, { autoAlpha: 0, y: 34, scale: 0.985, rotateX: -4, transformPerspective: 900 })
        io.observe(el)
      }
    }
    track(main)

    let refresh = 0
    const mo = new MutationObserver((muts) => {
      for (const m of muts) m.addedNodes.forEach((n) => n.nodeType === 1 && track(n))
      cancelAnimationFrame(refresh)
      refresh = requestAnimationFrame(() => ScrollTrigger.refresh())
    })
    mo.observe(main, { childList: true, subtree: true })

    return () => {
      io.disconnect()
      mo.disconnect()
      cancelAnimationFrame(flush)
      cancelAnimationFrame(refresh)
    }
  }, [mainRef, routeKey])
}
