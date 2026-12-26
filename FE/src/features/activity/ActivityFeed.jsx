import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns'
import {
  FolderKanban,
  CheckCircle2,
  Flame,
  NotebookPen,
  FileUp,
  Bookmark,
  Wallet,
  CalendarDays,
  Bell,
  Bot,
  UserRound,
  Circle,
} from 'lucide-react'
import { cn } from '../../lib/cn'

const ICONS = {
  'account.created': UserRound,
  'category.created': Circle,
  'project.created': FolderKanban,
  'project.updated': FolderKanban,
  'project.completed': CheckCircle2,
  'task.created': Circle,
  'task.completed': CheckCircle2,
  'milestone.completed': CheckCircle2,
  'habit.created': Flame,
  'habit.completed': Flame,
  'note.created': NotebookPen,
  'note.updated': NotebookPen,
  'file.uploaded': FileUp,
  'bookmark.added': Bookmark,
  'contact.added': UserRound,
  'interaction.logged': UserRound,
  'income.added': Wallet,
  'expense.added': Wallet,
  'calendarEvent.created': CalendarDays,
  'reminder.created': Bell,
  'reminder.completed': CheckCircle2,
  'prompt.created': NotebookPen,
  'agent.executed': Bot,
  'integration.connected': Circle,
}

const LABELS = {
  'account.created': 'Account created',
  'category.created': 'Category created',
  'project.created': 'Created project',
  'project.updated': 'Updated project',
  'project.completed': 'Completed project',
  'task.created': 'Created task',
  'task.completed': 'Completed task',
  'milestone.completed': 'Completed milestone',
  'habit.created': 'Started habit',
  'habit.completed': 'Completed habit',
  'note.created': 'Created note',
  'note.updated': 'Updated note',
  'file.uploaded': 'Uploaded file',
  'bookmark.added': 'Added bookmark',
  'contact.added': 'Added contact',
  'interaction.logged': 'Logged interaction',
  'income.added': 'Added income',
  'expense.added': 'Added expense',
  'calendarEvent.created': 'Created event',
  'reminder.created': 'Created reminder',
  'reminder.completed': 'Completed reminder',
  'prompt.created': 'Created prompt',
  'agent.executed': 'Ran AI agent',
  'integration.connected': 'Connected integration',
}

function dayLabel(d) {
  if (isToday(d)) return 'Today'
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'EEEE, d MMMM')
}

export function ActivityFeed({ items, compact = false }) {
  if (!items?.length) {
    return (
      <p className="py-10 text-center text-[13px] text-muted-soft">
        No activity yet — it'll fill in as you use PersonalOS.
      </p>
    )
  }

  // Group by day for the full view.
  const groups = []
  for (const it of items) {
    const d = new Date(it.at)
    const key = compact ? '' : dayLabel(d)
    let g = groups.find((x) => x.key === key)
    if (!g) {
      g = { key, items: [] }
      groups.push(g)
    }
    g.items.push(it)
  }

  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.key || 'all'}>
          {g.key && (
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-soft">
              {g.key}
            </div>
          )}
          <ul className="space-y-1">
            {g.items.map((it) => {
              const Icon = ICONS[it.type] || Circle
              return (
                <li
                  key={it.id}
                  className={cn(
                    'flex items-center gap-3 rounded-md px-2 py-1.5',
                    !compact && 'hover:bg-surface-hover',
                  )}
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-surface-strong text-muted">
                    <Icon size={14} />
                  </span>
                  <span className="min-w-0 flex-1 text-[13px] text-ink-soft">
                    <span className="text-muted">{LABELS[it.type] || it.type}</span>
                    {it.title && <span className="text-ink"> · {it.title}</span>}
                  </span>
                  <time
                    className="shrink-0 text-[12px] text-muted-soft"
                    dateTime={it.at}
                    title={format(new Date(it.at), 'PPpp')}
                  >
                    {formatDistanceToNow(new Date(it.at), { addSuffix: true })}
                  </time>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
