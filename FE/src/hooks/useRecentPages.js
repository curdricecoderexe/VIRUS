import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { NAV } from '../lib/nav'

const KEY = 'personalos.recentPages'
const MAX = 5

/** Read the recent-route list (most-recent first). Safe in private mode. */
export function getRecentPages() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

/**
 * Records the routes the user visits so the command palette can offer a
 * "Recent" section. Writes to localStorage only — no React state — so the
 * palette reads a fresh list via getRecentPages() each time it opens.
 */
export function useTrackRecentPages() {
  const location = useLocation()
  useEffect(() => {
    const match = NAV.find((n) =>
      n.to === '/' ? location.pathname === '/' : location.pathname.startsWith(n.to),
    )
    if (!match) return
    try {
      const prev = getRecentPages()
      const next = [match.to, ...prev.filter((p) => p !== match.to)].slice(0, MAX)
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* private mode — recent list just stays empty */
    }
  }, [location.pathname])
}
