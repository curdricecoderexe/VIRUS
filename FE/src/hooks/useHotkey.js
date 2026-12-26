import { useEffect } from 'react'

/**
 * Bind a global keyboard shortcut.
 * @param {string|string[]} combo e.g. "mod+k", "shift+?", "escape"
 * @param {(e: KeyboardEvent) => void} handler
 * @param {{ enabled?: boolean, allowInInput?: boolean }} [opts]
 */
export function useHotkey(combo, handler, opts = {}) {
  const { enabled = true, allowInInput = false } = opts
  useEffect(() => {
    if (!enabled) return
    const combos = (Array.isArray(combo) ? combo : [combo]).map(parse)

    const onKey = (e) => {
      const tag = e.target?.tagName
      const typing =
        tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable
      if (typing && !allowInInput) return

      for (const c of combos) {
        const mod = c.mod ? e.metaKey || e.ctrlKey : !e.metaKey && !e.ctrlKey
        if (
          mod &&
          (!c.shift || e.shiftKey) &&
          (!c.alt || e.altKey) &&
          e.key.toLowerCase() === c.key
        ) {
          handler(e)
          return
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [combo, handler, enabled, allowInInput])
}

function parse(str) {
  const parts = str.toLowerCase().split('+')
  return {
    mod: parts.includes('mod'),
    shift: parts.includes('shift'),
    alt: parts.includes('alt'),
    key: parts[parts.length - 1],
  }
}
