import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, CornerDownLeft, Clock, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useGlobalSearch } from '../features/search/useGlobalSearch'
import { useAssistantUI } from '../features/assistant/hooks'
import { getRecentPages } from '../hooks/useRecentPages'
import { buildCommands, SEARCH_TYPE_META } from '../lib/commands'
import { NAV } from '../lib/nav'
import { cn } from '../lib/cn'

/**
 * Command + search palette. Mounted only while open (CommandProvider), so no
 * open/close reset logic. Two modes:
 *   - query < 2 chars → commands, grouped (Recent · Go to · Create · Actions)
 *   - query ≥ 2 chars → live results from /api/search, then matching commands
 */
export function CommandPalette({ onClose }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const auth = useAuth()
  const theme = useTheme()
  const openAssistant = useAssistantUI((s) => s.openAssistant)
  const search = useGlobalSearch(query)

  const commands = useMemo(() => buildCommands(), [])
  const recent = useMemo(() => {
    const labels = Object.fromEntries(NAV.map((n) => [n.to, n.label]))
    return getRecentPages()
      .filter((to) => labels[to])
      .map((to) => ({
        id: `recent:${to}`,
        label: labels[to],
        group: 'Recent',
        run: () => navigate(to),
        available: true,
      }))
  }, [navigate])

  // Flat, ordered list of selectable rows for the current query.
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const out = []

    if (search.active) {
      for (const g of search.groups) {
        const meta = SEARCH_TYPE_META[g.type] || { label: g.type }
        for (const item of g.items) {
          out.push({
            id: `${g.type}:${item.id}`,
            label: item.title,
            subtitle: item.subtitle,
            group: meta.label,
            available: true,
            run: () => {
              if (item.url) navigate(item.url)
            },
          })
        }
      }
    }

    const matchCmd = (c) =>
      !q || `${c.label} ${c.keywords || ''}`.toLowerCase().includes(q)

    const cmds = [...(q ? [] : recent), ...commands].filter(matchCmd)
    // Keep group order stable.
    const order = ['Recent', 'Go to', 'Create', 'Actions']
    cmds.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group))
    out.push(...cmds)
    return out
  }, [query, search.active, search.groups, commands, recent, navigate])

  const activeIndex = active >= rows.length ? 0 : active

  const choose = (row) => {
    if (!row || row.available === false) return
    row.run({ navigate, theme, auth, assistant: { open: () => openAssistant() } })
    onClose()
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive(Math.min(activeIndex + 1, rows.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive(Math.max(activeIndex - 1, 0))
    } else if (e.key === 'Enter') {
      choose(rows[activeIndex])
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  // Render rows grouped, but keep a running flat index for keyboard nav.
  let flatIndex = -1
  const groups = []
  for (const row of rows) {
    let g = groups.find((x) => x.name === row.group)
    if (!g) {
      g = { name: row.group, items: [] }
      groups.push(g)
    }
    flatIndex += 1
    g.items.push({ ...row, _i: flatIndex })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh]"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-xl border border-hairline-strong bg-bg-elevated shadow-[var(--shadow)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-hairline px-3">
          <Search size={16} className="shrink-0 text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            placeholder="Search everything, or run a command…"
            className="h-12 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted-soft"
          />
          {search.isFetching && (
            <Loader2 size={14} className="shrink-0 animate-spin text-muted-soft" />
          )}
        </div>

        <div className="max-h-[52vh] overflow-y-auto p-1.5">
          {rows.length === 0 && (
            <p className="px-3 py-8 text-center text-[13px] text-muted">
              {search.active ? 'No matches' : 'Type to search'}
            </p>
          )}

          {groups.map((g) => (
            <div key={g.name} className="mb-1 last:mb-0">
              <div className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-soft">
                {g.name}
              </div>
              {g.items.map((row) => {
                const selected = row._i === activeIndex
                const disabled = row.available === false
                return (
                  <button
                    key={row.id}
                    disabled={disabled}
                    onMouseEnter={() => setActive(row._i)}
                    onClick={() => choose(row)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-[13px]',
                      selected ? 'bg-accent-subtle text-ink' : 'text-ink-soft',
                      disabled && 'cursor-not-allowed opacity-40',
                    )}
                  >
                    {g.name === 'Recent' && (
                      <Clock size={14} className="shrink-0 text-muted-soft" />
                    )}
                    <span className="min-w-0 flex-1 truncate">
                      {row.label}
                      {row.subtitle && (
                        <span className="ml-2 text-muted-soft">{row.subtitle}</span>
                      )}
                    </span>
                    {disabled && row.phase && (
                      <span className="shrink-0 font-mono text-[10px] text-muted-soft">
                        phase {row.phase}
                      </span>
                    )}
                    {selected && !disabled && (
                      <CornerDownLeft size={13} className="shrink-0 text-muted" />
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 border-t border-hairline px-3 py-2 text-[11px] text-muted-soft">
          <span><kbd className="font-mono">↑↓</kbd> navigate</span>
          <span><kbd className="font-mono">↵</kbd> select</span>
          <span><kbd className="font-mono">esc</kbd> close</span>
        </div>
      </div>
    </div>
  )
}
