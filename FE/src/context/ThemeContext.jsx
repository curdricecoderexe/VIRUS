import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const ThemeContext = createContext(null)
const STORAGE_KEY = 'personalos.theme'
const PALETTE_KEY = 'personalos.palette'
const GLASS_KEY = 'personalos.glass'

export const PALETTES = [
  { id: 'ocean', label: 'Ocean', swatch: ['#4f8cff', '#9b7bff'] },
  { id: 'rose', label: 'Rose', swatch: ['#f9a8d4', '#f472b6'] },
  { id: 'cherry', label: 'Cherry', swatch: ['#fda4af', '#e11d48'] },
  { id: 'peach', label: 'Peach', swatch: ['#fed7aa', '#fb923c'] },
  { id: 'butter', label: 'Butter', swatch: ['#fef08a', '#facc15'] },
  { id: 'latte', label: 'Latte', swatch: ['#e6ccb2', '#b08968'] },
  { id: 'sage', label: 'Sage', swatch: ['#c9d7a8', '#6a9c78'] },
  { id: 'sky', label: 'Sky', swatch: ['#bae6fd', '#38bdf8'] },
  { id: 'lilac', label: 'Lilac', swatch: ['#ddd6fe', '#a78bfa'] },
  { id: 'pearl', label: 'Pearl', swatch: ['#f4f4f5', '#a1a1aa'] },
]

function stored(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback
  } catch {
    return fallback
  }
}

function resolve(pref) {
  if (pref === 'system') {
    return window.matchMedia?.('(prefers-color-scheme: light)').matches
      ? 'light'
      : 'dark'
  }
  return pref
}

function apply(mode) {
  const root = document.documentElement
  root.classList.toggle('light', mode === 'light')
}

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || 'dark'
    } catch {
      return 'dark'
    }
  })

  const [palette, setPalette] = useState(() => stored(PALETTE_KEY, 'ocean'))
  const [glass, setGlass] = useState(() => stored(GLASS_KEY, 'on') === 'on')

  const mode = resolve(preference)

  useEffect(() => {
    const root = document.documentElement
    if (palette === 'ocean') root.removeAttribute('data-palette')
    else root.setAttribute('data-palette', palette)
    root.setAttribute('data-glass', glass ? 'on' : 'off')
    try {
      localStorage.setItem(PALETTE_KEY, palette)
      localStorage.setItem(GLASS_KEY, glass ? 'on' : 'off')
    } catch {
      /* private mode — fine */
    }
  }, [palette, glass])

  useEffect(() => {
    apply(mode)
  }, [mode])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, preference)
    } catch {
      /* private mode — fine */
    }
    if (preference !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const handler = () => apply(resolve('system'))
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [preference])

  const value = useMemo(
    () => ({
      preference,
      mode,
      setPreference,
      toggle: () => setPreference(mode === 'dark' ? 'light' : 'dark'),
      palette,
      setPalette,
      glass,
      setGlass,
    }),
    [preference, mode, palette, glass],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
