import { format, isToday, isYesterday } from 'date-fns'
import { CheckCircle2, History, Star, Trash2 } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Spinner } from '../../components/ui/Spinner'
import { useStudySessions } from './hooks'
import { fmtDuration } from './timerEngine'
import { EmptyCard } from '../../components/ui/EmptyCard'

function dayLabel(d) {
  if (isToday(d)) return 'Today'
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'EEEE, d MMM yyyy')
}

export function SessionHistory() {
  const { items, isLoading, remove } = useStudySessions()

  if (isLoading) {
    return (
      <div className="grid place-items-center py-16">
        <Spinner />
      </div>
    )
  }
  if (!items.length) {
    return (
      <EmptyCard seed="sessionhistory-0">
        <History size={22} className="text-muted-soft" />
        <p className="text-[13px] text-muted">No study sessions yet.</p>
      </EmptyCard>
    )
  }

  // Group by local calendar day.
  const groups = []
  for (const s of items) {
    const d = new Date(s.startedAt)
    const key = format(d, 'yyyy-MM-dd')
    let g = groups[groups.length - 1]
    if (!g || g.key !== key) {
      g = { key, label: dayLabel(d), total: 0, sessions: [] }
      groups.push(g)
    }
    g.total += s.focusSeconds
    g.sessions.push(s)
  }

  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <section key={g.key}>
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="text-[13px] font-semibold text-ink">{g.label}</h3>
            <span className="text-[12px] tabular-nums text-muted">{fmtDuration(g.total)} focused</span>
          </div>
          <Card className="divide-y divide-hairline">
            {g.sessions.map((s) => (
              <div key={s.id} className="group flex gap-3 px-4 py-3">
                <div className="w-24 shrink-0 text-[12px] tabular-nums text-muted">
                  {format(new Date(s.startedAt), 'h:mm a')}
                  <div className="text-muted-soft">→ {format(new Date(s.endedAt), 'h:mm a')}</div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-[13px]">
                    <span className="font-medium text-ink">{s.subject}</span>
                    {s.topic && <span className="text-muted">· {s.topic}</span>}
                    {s.focusRating && (
                      <span className="inline-flex items-center gap-0.5 text-[12px] text-amber-400">
                        <Star size={12} className="fill-amber-400" /> {s.focusRating}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 text-[12px] text-muted">
                    <span className="tabular-nums">{fmtDuration(s.focusSeconds)} focus</span>
                    {s.breakSeconds > 0 && <span className="tabular-nums">{fmtDuration(s.breakSeconds)} break</span>}
                    {s.mode === 'pomodoro' && <span>🍅 {s.pomodoros}</span>}
                    {s.interruptions > 0 && <span>{s.interruptions} pause{s.interruptions === 1 ? '' : 's'}</span>}
                  </div>
                  {s.tasksCompleted?.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5">
                      {s.tasksCompleted.map((x, i) => (
                        <li key={i} className="flex items-center gap-1.5 text-[12px] text-ink-soft">
                          <CheckCircle2 size={12} className="text-success" /> {x.title}
                        </li>
                      ))}
                    </ul>
                  )}
                  {s.notes && <p className="mt-1.5 whitespace-pre-wrap text-[12px] text-muted">{s.notes}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Delete this session from your history?')) remove(s.id)
                  }}
                  aria-label="Delete session"
                  className="self-start rounded p-1 text-muted opacity-100 hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </Card>
        </section>
      ))}
    </div>
  )
}
