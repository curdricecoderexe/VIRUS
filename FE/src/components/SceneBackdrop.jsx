import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../lib/motion'

/**
 * Full-screen photo behind the page, cross-fading between pages with a slow
 * Ken Burns drift. While it's showing, <html data-scene="photo"> switches the
 * cards to liquid glass (see index.css), and a pointer light follows the mouse
 * across whichever glass panel it's over.
 */
export function SceneBackdrop({ src }) {
  const root = useRef(null)
  const [layers, setLayers] = useState(() => (src ? [{ src, key: 0 }] : []))
  const counter = useRef(0)

  // New photo → add a layer on top; old layers are removed once it fades in.
  useEffect(() => {
    if (!src) return
    setLayers((ls) => (ls.at(-1)?.src === src ? ls : [...ls.slice(-1), { src, key: ++counter.current }]))
  }, [src])

  useLayoutEffect(() => {
    const top = root.current?.lastElementChild
    if (!top || prefersReducedMotion()) return undefined
    const img = top.querySelector('img')
    const tl = gsap.timeline()
    tl.fromTo(top, { opacity: 0 }, { opacity: 1, duration: 1.1, ease: 'power2.out' })
    const drift = gsap.fromTo(img, { scale: 1.14, xPercent: -1.5 }, { scale: 1.04, xPercent: 1.5, duration: 30, ease: 'sine.inOut', yoyo: true, repeat: -1 })
    return () => {
      tl.kill()
      drift.kill()
    }
  }, [layers])

  useEffect(() => {
    const html = document.documentElement
    if (src) html.dataset.scene = 'photo'
    else delete html.dataset.scene
    return () => {
      delete html.dataset.scene
    }
  }, [src])

  // Specular light: each glass panel brightens where the pointer is.
  useEffect(() => {
    if (!src) return undefined
    let last = null
    const onMove = (e) => {
      const el = e.target.closest?.('.glass-panel')
      if (last && last !== el) last.style.removeProperty('--lit')
      if (!el) {
        last = null
        return
      }
      const b = el.getBoundingClientRect()
      el.style.setProperty('--mx', `${e.clientX - b.left}px`)
      el.style.setProperty('--my', `${e.clientY - b.top}px`)
      el.style.setProperty('--lit', '1')
      last = el
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      last?.style.removeProperty('--lit')
    }
  }, [src])

  if (!src) return null
  return (
    <div ref={root} className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      {layers.map((l) => (
        <div key={l.key} className="absolute inset-0">
          <img
            src={l.src}
            alt=""
            className="h-full w-full object-cover"
            onLoad={() => setLayers((ls) => (ls.length > 1 && ls.at(-1).key === l.key ? ls.slice(-1) : ls))}
          />
          <div className="scene-veil absolute inset-0" />
        </div>
      ))}
    </div>
  )
}
