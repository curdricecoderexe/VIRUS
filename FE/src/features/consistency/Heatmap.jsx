import { useMemo } from 'react'
import { addDays, format, parseISO, startOfWeek } from 'date-fns'
import { cn } from '../../lib/cn'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/**
 * GitHub-style contribution grid. Columns = weeks (Sun-anchored), rows = weekdays.
 * `days`: [{ date: 'YYYY-MM-DD', completed, value }]. `color`: the habit's hex.
 */
export function Heatmap({ days = [], from, to, color = '#4f8cff', onToggleDay, max }) {
  const scale = max || Math.max(1, ...days.map((d) => d.value || 0))
  const { weeks, monthLabels } = useMemo(() => {
    const done = new Map(days.map((d) => [d.date, d]))
    const end = to ? parseISO(to) : new Date()
    const start = startOfWeek(from ? parseISO(from) : addDays(end, -363), { weekStartsOn: 0 })

    const cols = []
    let cursor = start
    let guard = 0
    while (cursor <= end && guard < 60) {
      const col = []
      for (let i = 0; i < 7; i += 1) {
        const key = format(cursor, 'yyyy-MM-dd')
        col.push({ key, date: new Date(cursor), inRange: cursor <= end, entry: done.get(key) })
        cursor = addDays(cursor, 1)
      }
      cols.push(col)
      guard += 1
    }

    const labels = cols.map((col, i) => {
      const first = col[0].date
      const prev = i > 0 ? cols[i - 1][0].date : null
      return !prev || prev.getMonth() !== first.getMonth() ? MONTHS[first.getMonth()] : ''
    })
    return { weeks: cols, monthLabels: labels }
  }, [days, from, to])

  const today = format(new Date(), 'yyyy-MM-dd')
  const total = days.reduce((s, d) => s + (d.completed || d.value > 0 ? 1 : 0), 0)

  return (
    <div className="overflow-x-auto pb-1">
      <div className="inline-flex flex-col gap-1">
        <div className="flex gap-[3px] pl-0 text-[10px] text-muted-soft">
          {monthLabels.map((m, i) => (
            <div key={i} className="w-[11px] shrink-0">
              {m}
            </div>
          ))}
        </div>
        <div className="flex gap-[3px]">
          {weeks.map((col, ci) => (
            <div key={ci} className="flex flex-col gap-[3px]">
              {col.map((cell) => {
                const val = cell.entry?.value ?? (cell.entry?.completed ? 1 : 0)
                const filled = cell.entry?.completed || val > 0
                const intensity = filled ? Math.max(0.25, Math.min(1, val / scale)) : 0
                const clickable = cell.inRange && onToggleDay && cell.key === today
                return (
                  <button
                    key={cell.key}
                    type="button"
                    disabled={!clickable}
                    onClick={() => clickable && onToggleDay(cell.key, !filled)}
                    title={`${cell.key}${filled ? ` · ${val}` : ''}`}
                    className={cn(
                      'h-[11px] w-[11px] shrink-0 rounded-[2px] border transition-transform disabled:opacity-40',
                      clickable && 'hover:scale-125',
                    )}
                    style={{
                      background: filled
                        ? `color-mix(in srgb, ${color} ${Math.round(intensity * 100)}%, var(--surface-strong))`
                        : 'var(--surface-strong)',
                      borderColor: cell.key === today ? 'var(--accent)' : 'transparent',
                      visibility: cell.inRange ? 'visible' : 'hidden',
                    }}
                  />
                )
              })}
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-3 text-[10px] text-muted-soft">
          <span>{total} check-ins in this period</span>
          <span className="flex items-center gap-1">
            Less
            {[0, 0.35, 0.6, 0.85, 1].map((t, i) => (
              <span
                key={i}
                className="h-[10px] w-[10px] rounded-[2px]"
                style={{
                  background:
                    t === 0
                      ? 'var(--surface-strong)'
                      : `color-mix(in srgb, ${color} ${Math.round(t * 100)}%, var(--surface-strong))`,
                }}
              />
            ))}
            More
          </span>
        </div>
      </div>
    </div>
  )
}
