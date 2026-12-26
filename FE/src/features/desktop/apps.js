import { Info, SquareTerminal } from 'lucide-react'
import { NAV } from '../../lib/nav'

// Squircle gradients per section — Yaru/Adwaita-ish but brighter.
const SECTION_TINT = {
  Life: ['#ff8a5b', '#e2466e'],
  Work: ['#4f8cff', '#2a5bd7'],
  Explore: ['#21c58e', '#0b8f74'],
  Knowledge: ['#b07bff', '#6c47e6'],
  'Money & people': ['#f5b400', '#e07a00'],
  System: ['#7c8696', '#4a5363'],
}

const slug = (to) => (to === '/' ? 'dashboard' : to.slice(1).replace(/\//g, '-'))

/** Every app the desktop can open: each page in the nav, plus native apps. */
export const APPS = [
  ...NAV.map((n) => ({
    id: slug(n.to),
    name: n.label,
    icon: n.icon,
    route: n.to,
    section: n.section,
    tint: SECTION_TINT[n.section] || SECTION_TINT.System,
    keywords: `${n.label} ${n.section} ${n.to}`.toLowerCase(),
  })),
  {
    id: 'terminal',
    name: 'Terminal',
    icon: SquareTerminal,
    native: 'terminal',
    section: 'System',
    tint: ['#2b2f38', '#111318'],
    keywords: 'terminal shell console bash command',
    size: { w: 760, h: 460 },
  },
  {
    id: 'about',
    name: 'About this OS',
    icon: Info,
    native: 'about',
    section: 'System',
    tint: ['#5b6cff', '#8f5bff'],
    keywords: 'about system info neofetch version',
    size: { w: 560, h: 420 },
  },
]

export const appById = (id) => APPS.find((a) => a.id === id)

export const DOCK_DEFAULT = ['dashboard', 'today', 'brain', 'tasks', 'notes', 'connect', 'explore', 'library', 'finance', 'terminal']

export const WALLPAPERS = [1022, 1036, 1015, 1043, 1039, 1018, 1044, 1056, 29, 15, 1067, 903]

export function searchApps(q) {
  const t = q.trim().toLowerCase()
  if (!t) return APPS
  return APPS.map((a) => {
    const n = a.name.toLowerCase()
    const score = n.startsWith(t) ? 3 : n.includes(t) ? 2 : a.keywords.includes(t) ? 1 : 0
    return { a, score }
  })
    .filter((x) => x.score)
    .sort((x, y) => y.score - x.score)
    .map((x) => x.a)
}
