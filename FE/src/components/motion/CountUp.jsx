import { useEffect, useRef } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/motion'

/** A number that counts up to `value` (and glides between later values). */
export function CountUp({ value = 0, decimals = 0, format, duration = 1.2, className }) {
  const ref = useRef(null)
  const from = useRef(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const fmt = (v) => (format ? format(v) : Number(v).toFixed(decimals))
    const target = Number(value) || 0
    if (prefersReducedMotion()) {
      el.textContent = fmt(target)
      from.current = target
      return undefined
    }
    const obj = { v: from.current }
    const tween = gsap.to(obj, {
      v: target,
      duration,
      ease: 'power3.out',
      onUpdate: () => {
        el.textContent = fmt(obj.v)
      },
    })
    from.current = target
    return () => tween.kill()
  }, [value, decimals, format, duration])

  return <span ref={ref} className={className} aria-label={String(value)} />
}
