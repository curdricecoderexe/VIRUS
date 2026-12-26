import { areaColor } from './palette'
import { formatDistanceToNow } from 'date-fns'


export const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)

export const fmtMin = (m) => {
  const v = Math.round(m || 0)
  if (v < 60) return `${v}m`
  const h = Math.floor(v / 60)
  return v % 60 ? `${h}h ${v % 60}m` : `${h}h`
}

/** One line describing a brain node's value in its own unit. */
export function fmtValue(n) {
  const v = n.value ?? 0
  if (n.empty) return n.hint || 'Nothing here yet'
  // Groups measured in mixed or per-item units read best as their average.
  if (n.children?.length && !['min', 'tasks', 'words'].includes(n.unit) && !(n.unit === '₹' && v)) {
    return typeof n.progress === 'number' ? `${n.progress}% on average · ${n.children.length} inside` : `${n.children.length} inside`
  }
  switch (n.unit) {
    case 'min':
      return `${fmtMin(v)} studied${n.target ? ` of ${fmtMin(n.target)}` : ''}`
    case '₹':
      return n.target ? `${inr(v)} of ${inr(n.target)}` : inr(v)
    case 'task':
      return n.done ? 'Done' : n.progress === 50 ? 'In progress' : 'Open'
    case 'tasks':
      return `${v}/${n.target} tasks done`
    case 'days':
      return `${v}/${n.target} check-ins · last 30 days${n.streak ? ` · 🔥 ${n.streak}` : ''}`
    case '%':
      return `${v}% there`
    case 'words':
      return `${Number(v).toLocaleString('en-IN')} words${n.count ? ` · ${n.count} notes` : ''}`
    case 'glasses':
      return `${v} of ${n.target} glasses a day`
    case '/10':
    case '/5':
    case '/100':
      return `${v}${n.unit}`
    default:
      return n.progress !== null && n.progress !== undefined ? `${n.progress}%` : `${v}`
  }
}

export const since = (d) => (d ? formatDistanceToNow(new Date(d), { addSuffix: true }) : null)

/** API areas → RadialMap nodes (keeps the original under `raw`). */
export function normalizeBrain(areas = [], mode = 'dark') {
  const walk = (n, color) => ({
    id: n.id,
    name: n.name,
    done: !!n.done,
    value: n.value || 0,
    target: n.target || 0,
    progress: n.progress ?? null,
    color: n.color || color,
    icon: n.icon,
    raw: n,
    children: (n.children || []).map((c) => walk(c, n.color || color)),
  })
  return areas.map((a) => walk({ ...a, color: undefined }, areaColor(a.id, mode)))
}
