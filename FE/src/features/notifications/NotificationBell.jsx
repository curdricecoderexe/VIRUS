import { useEffect, useRef, useState } from 'react'
import { Bell, Check } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { useNotifications } from './useNotifications'
import { cn } from '../../lib/cn'

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { items, unread, markRead, markAllRead } = useNotifications()

  useEffect(() => {
    if (!open) return
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-md p-2 text-muted hover:bg-surface-hover hover:text-ink"
        aria-label="Notifications"
      >
        <Bell size={16} />
        {unread > 0 && (
          <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-contrast">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-80 overflow-hidden rounded-[18px] border border-hairline-strong bg-bg-elevated shadow-[var(--shadow)]">
          <div className="flex items-center justify-between border-b border-hairline px-3 py-2">
            <span className="text-[13px] font-semibold text-ink">Notifications</span>
            {unread > 0 && (
              <button
                onClick={() => markAllRead()}
                className="flex items-center gap-1 text-[12px] text-accent hover:underline"
              >
                <Check size={12} /> Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {items.length === 0 && (
              <li className="px-3 py-8 text-center text-[13px] text-muted-soft">
                You're all caught up
              </li>
            )}
            {items.map((n) => (
              <li key={n.id}>
                <button
                  onClick={() => n.status !== 'read' && markRead(n.id)}
                  className={cn(
                    'flex w-full flex-col gap-0.5 border-b border-hairline px-3 py-2.5 text-left last:border-0 hover:bg-surface-hover',
                    n.status !== 'read' && 'bg-accent-subtle/40',
                  )}
                >
                  <span className="flex items-center gap-2 text-[13px] font-medium text-ink">
                    {n.status !== 'read' && (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    )}
                    {n.title}
                  </span>
                  {n.body && (
                    <span className="text-[12px] text-muted line-clamp-2">{n.body}</span>
                  )}
                  <span className="text-[11px] text-muted-soft">
                    {formatDistanceToNow(new Date(n.sendAt), { addSuffix: true })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
