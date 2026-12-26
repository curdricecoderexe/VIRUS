import { WidgetEmpty, WidgetPending, Stat } from './WidgetShell'

/**
 * key → { title, phase, render(data) }
 *
 * Every renderer receives the widget's payload from GET /api/dashboard. While a
 * module is unbuilt its payload is `{ pending: true, ...emptyShape }` and we
 * show WidgetPending. Each feature phase fills in its renderer's data branch.
 */

const list = (items, renderItem, empty) =>
  items?.length ? (
    <ul className="flex-1 space-y-2 text-[13px]">{items.map(renderItem)}</ul>
  ) : (
    <WidgetEmpty>{empty}</WidgetEmpty>
  )

export const WIDGET_REGISTRY = {
  tasks: {
    title: "Today's tasks",
    phase: 8,
    render: (d) =>
      d.pending ? (
        <WidgetPending phase={8} />
      ) : (
        list(
          d.items,
          (t) => (
            <li key={t.id} className="flex items-center gap-2">
              <span className="flex-1 truncate">{t.title}</span>
              {t.overdue && <span className="text-[11px] text-danger">overdue</span>}
            </li>
          ),
          'Nothing due today',
        )
      ),
  },
  calendar: {
    title: 'Upcoming events',
    phase: 12,
    render: (d) =>
      d.pending ? (
        <WidgetPending phase={12} />
      ) : (
        list(
          d.items,
          (e, i) => (
            <li key={`${e.id}-${i}`} className="flex items-center gap-2">
              <span className="flex-1 truncate">{e.title}</span>
              <span className="text-muted-soft">
                {new Date(e.start).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  ...(e.allDay ? {} : { hour: 'numeric', minute: '2-digit' }),
                })}
              </span>
            </li>
          ),
          'Nothing on the calendar',
        )
      ),
  },
  streak: {
    title: 'Consistency',
    phase: 9,
    render: (d) =>
      d.pending ? (
        <WidgetPending phase={9} />
      ) : !d.habitCount ? (
        <WidgetEmpty>No habits yet</WidgetEmpty>
      ) : (
        <div className="flex flex-1 flex-col justify-center gap-3">
          <div className="flex items-center gap-6">
            <Stat label="Current streak" value={`${d.current} d`} tone="accent" />
            <Stat label="Longest" value={`${d.longest} d`} />
            <Stat label="This week" value={`${d.weekConsistency}%`} />
          </div>
          <div className="text-[12px] text-muted">
            Today {d.todayDone}/{d.todayTotal} done
          </div>
        </div>
      ),
  },
  projects: {
    title: 'Project progress',
    phase: 7,
    render: (d) =>
      d.pending ? (
        <WidgetPending phase={7} />
      ) : (
        list(
          d.items,
          (p) => (
            <li key={p.id} className="flex items-center gap-3">
              <span className="flex-1 truncate">{p.name}</span>
              <span className="text-muted tabular-nums">{p.progress}%</span>
            </li>
          ),
          'No active projects',
        )
      ),
  },
  productivity: {
    title: 'Productivity',
    phase: 18,
    render: (d) =>
      d.pending ? (
        <WidgetPending phase={18} />
      ) : (
        <div className="flex flex-1 items-center gap-6">
          <Stat label="Tasks done (7d)" value={d.tasksCompleted7d} />
          <Stat label="Hours tracked (7d)" value={d.hoursTracked7d} />
        </div>
      ),
  },
  finance: {
    title: 'Income / expense',
    phase: 13,
    render: (d) =>
      d.pending ? (
        <WidgetPending phase={13} />
      ) : (
        <div className="flex flex-1 items-center gap-6">
          <Stat label="Income (MTD)" value={fmt(d.income, d.currency)} tone="success" />
          <Stat label="Expense (MTD)" value={fmt(d.expense, d.currency)} tone="danger" />
          <Stat label="Net" value={fmt(d.net, d.currency)} />
        </div>
      ),
  },
  notes: {
    title: 'Recent notes',
    phase: 10,
    render: (d) =>
      d.pending ? (
        <WidgetPending phase={10} />
      ) : (
        list(d.items, (n) => <li key={n.id}>{n.title}</li>, 'No notes yet')
      ),
  },
  files: {
    title: 'Recent files',
    phase: 11,
    render: (d) =>
      d.pending ? (
        <WidgetPending phase={11} />
      ) : (
        list(d.items, (f) => <li key={f.id}>{f.name}</li>, 'No files yet')
      ),
  },
  calls: {
    title: 'Recent calls',
    phase: 15,
    render: (d) =>
      d.pending ? (
        <WidgetPending phase={15} />
      ) : (
        list(d.items, (c) => <li key={c.id}>{c.person}</li>, 'No interactions logged')
      ),
  },
  bookmarks: {
    title: 'Bookmarks',
    phase: 14,
    render: (d) =>
      d.pending ? (
        <WidgetPending phase={14} />
      ) : (
        list(d.items, (b) => <li key={b.id}>{b.title}</li>, 'No bookmarks yet')
      ),
  },
  reminders: {
    title: 'Reminders',
    phase: 16,
    render: (d) =>
      d.pending ? (
        <WidgetPending phase={16} />
      ) : (
        list(d.items, (r) => <li key={r.id}>{r.title}</li>, 'Nothing to be reminded of')
      ),
  },
  ai: {
    title: 'AI recommendations',
    phase: 20,
    render: (d) =>
      d.pending ? (
        <WidgetPending phase={20} />
      ) : (
        list(d.items, (r, i) => <li key={i}>{r.text}</li>, 'No recommendations right now')
      ),
  },
}

function fmt(n, currency = 'INR') {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(n || 0)
  } catch {
    return `${n ?? 0}`
  }
}
