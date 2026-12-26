import { useMemo, useState } from 'react'
import { addDays, format } from 'date-fns'
import {
  Plus,
  Flame,
  Pencil,
  ChevronRight,
  Trophy,
  CalendarCheck,
  CheckCircle2,
  TrendingUp,
  Check,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { DynamicForm } from '../features/portfolio/DynamicForm'
import { useHabits, useHabitStats, useHeatmap } from '../features/consistency/hooks'
import { Heatmap } from '../features/consistency/Heatmap'
import { ConsistencyInsights } from '../features/consistency/Insights'
import { habitFields, FREQUENCY_META, WEEKDAYS, toTags } from '../features/consistency/config'
import { cn } from '../lib/cn'
import { PageHero } from '../components/motion/PageHero'
import { EmptyCard } from '../components/ui/EmptyCard'

const TODAY = () => format(new Date(), 'yyyy-MM-dd')
const TABS = [
  { id: 'Habits', icon: Flame },
  { id: 'Insights', icon: TrendingUp },
]

export function Consistency() {
  const habits = useHabits()
  const { data: stats, isLoading: statsLoading } = useHabitStats()
  const [modal, setModal] = useState(null) // { habit } | { new: true } | null
  const [tab, setTab] = useState('Habits')

  const submit = async (data) => {
    if (modal?.habit) await habits.update({ id: modal.habit.id, data })
    else await habits.create(data)
    setModal(null)
  }

  return (
    <div className="space-y-5">
      <PageHero
        page="consistency"
        eyebrow="Life"
        title="Small steps,"
        accent="every day"
        subtitle={<>Build habits and keep your streaks alive.</>}
        actions={
          <>
            <Button size="sm" onClick={() => setModal({ new: true })}>
            <Plus size={14} /> New habit
            </Button>
          </>
        }
      />

      <div className="flex gap-1 border-b border-hairline">
        {TABS.map(({ id, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              '-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-[13px] font-medium transition-colors',
              tab === id
                ? 'border-accent text-ink'
                : 'border-transparent text-muted hover:border-hairline-strong hover:text-ink',
            )}
          >
            <Icon size={13} className={tab === id ? 'text-accent' : 'text-muted-soft'} />
            {id}
          </button>
        ))}
      </div>

      {tab === 'Insights' ? (
        <ConsistencyInsights />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat
              icon={Flame}
              label="Current streak"
              value={statsLoading ? '—' : `${stats?.currentStreak ?? 0} d`}
              accent
            />
            <Stat
              icon={Trophy}
              label="Longest streak"
              value={statsLoading ? '—' : `${stats?.longestStreak ?? 0} d`}
            />
            <Stat
              icon={CalendarCheck}
              label="This week"
              value={statsLoading ? '—' : `${stats?.weekConsistency ?? 0}%`}
              progress={statsLoading ? null : stats?.weekConsistency ?? 0}
            />
            <Stat
              icon={CheckCircle2}
              label="Today"
              value={statsLoading ? '—' : `${stats?.today?.done ?? 0}/${stats?.today?.total ?? 0}`}
              progress={
                statsLoading || !stats?.today?.total
                  ? null
                  : (stats.today.done / stats.today.total) * 100
              }
            />
          </div>

          {habits.isLoading ? (
            <div className="grid place-items-center py-16">
              <Spinner />
            </div>
          ) : habits.items.length === 0 ? (
            <EmptyCard seed="consistency-0">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-accent-subtle">
                <Flame size={20} className="text-accent" />
              </span>
              <div>
                <p className="text-[13px] font-medium text-ink">No habits yet</p>
                <p className="mt-0.5 text-[12px] text-muted">Add one below to start your first streak.</p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setModal({ new: true })}>
                <Plus size={13} /> New habit
              </Button>
            </EmptyCard>
          ) : (
            <div className="space-y-3">
              {habits.items.map((h) => (
                <HabitRow
                  key={h.id}
                  habit={h}
                  onEdit={() => setModal({ habit: h })}
                  onCheck={(date) => habits.check({ id: h.id, date })}
                  onUncheck={(date) => habits.uncheck({ id: h.id, date })}
                />
              ))}
            </div>
          )}
        </>
      )}

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal?.habit ? 'Edit habit' : 'New habit'}
        size="lg"
      >
        {modal && (
          <DynamicForm
            fields={habitFields}
            initial={modal.habit ? flatten(modal.habit) : {}}
            onSubmit={submit}
            onCancel={() => setModal(null)}
            busy={habits.busy}
            submitLabel={modal.habit ? 'Save' : 'Create habit'}
          />
        )}
        {modal?.habit && (
          <div className="mt-3 border-t border-hairline pt-3">
            <button
              onClick={async () => {
                if (confirm('Delete this habit and all its history?')) {
                  await habits.remove(modal.habit.id)
                  setModal(null)
                }
              }}
              className="text-[12px] text-danger hover:underline"
            >
              Delete habit
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}

/** doc → flat form values for DynamicForm */
function flatten(h) {
  return {
    ...h,
    type: h.type ?? 'habit',
    frequency: h.frequency?.type ?? 'daily',
    target: h.frequency?.target ?? 1,
    days: h.frequency?.days ?? [],
    category: toTags(h.category),
  }
}

function HabitRow({ habit, onEdit, onCheck, onUncheck }) {
  const [open, setOpen] = useState(false)
  const { data } = useHeatmap(habit.id)
  const doneSet = useMemo(
    () => new Set((data?.days ?? []).filter((d) => d.completed).map((d) => d.date)),
    [data],
  )

  const strip = useMemo(() => {
    const out = []
    for (let i = 13; i >= 0; i -= 1) out.push(format(addDays(new Date(), -i), 'yyyy-MM-dd'))
    return out
  }, [])

  const toggle = (date) => (doneSet.has(date) ? onUncheck(date) : onCheck(date))
  const freqLabel = (() => {
    const f = habit.frequency || {}
    if (f.type === 'weekly') {
      if (f.days?.length) {
        return f.days
          .slice()
          .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
          .map((d) => WEEKDAYS.find((w) => w.value === d)?.label)
          .join('/')
      }
      return `${f.target ?? 1}× / week`
    }
    if (f.type === 'monthly') return `${f.target ?? 1}× / month`
    if (f.type === 'yearly') return `${f.target ?? 1}× / year`
    return FREQUENCY_META.daily.label
  })()

  const todayDone = doneSet.has(TODAY())

  return (
    <Card className="p-3.5 transition-all hover:border-hairline-strong hover:shadow-[var(--shadow)]">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <ChevronRight
            size={14}
            className={cn('shrink-0 text-muted-soft transition-transform', open && 'rotate-90')}
          />
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ background: habit.color, boxShadow: `0 0 0 3px ${habit.color}26` }}
          />
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-medium text-ink">{habit.name}</span>
            <span className="block truncate text-[11px] text-muted-soft">
              {freqLabel}
              {habit.type === 'learning' ? ' · Learning' : ''}
              {toTags(habit.category).length ? ` · ${toTags(habit.category).join(', ')}` : ''}
            </span>
          </span>
        </button>

        <span
          className={cn(
            'flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[12px] font-medium tabular-nums',
            habit.stats?.currentStreak ? 'bg-warning/10 text-warning' : 'text-muted-soft',
          )}
          title="Current streak"
        >
          <Flame size={13} className={habit.stats?.currentStreak ? 'text-warning' : 'text-muted-soft'} />
          {habit.stats?.currentStreak ?? 0} d
        </span>

        {/* last 14 days — history only, today is toggled via the check button */}
        <div className="flex shrink-0 items-center gap-[3px]" title="Last 14 days">
          {strip.map((date) => {
            const done = doneSet.has(date)
            const isToday = date === TODAY()
            return (
              <span
                key={date}
                title={`${date}${done ? ' · done' : ''}`}
                className={cn('h-4 w-4 rounded-[3px] border', !done && 'opacity-45')}
                style={{
                  background: done ? habit.color : 'var(--surface-strong)',
                  borderColor: isToday ? 'var(--accent)' : 'transparent',
                }}
              />
            )
          })}
          <button
            type="button"
            onClick={() => toggle(TODAY())}
            title={todayDone ? 'Mark today undone' : 'Mark today done'}
            className={cn(
              'ml-1.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-all active:scale-95',
              todayDone
                ? 'border-transparent text-white'
                : 'border-hairline-strong text-muted-soft hover:border-accent hover:text-accent',
            )}
            style={todayDone ? { background: habit.color } : undefined}
          >
            <Check size={13} strokeWidth={2.75} />
          </button>
        </div>

        <button
          onClick={onEdit}
          className="shrink-0 rounded p-1.5 text-muted-soft hover:bg-surface-hover hover:text-ink"
          aria-label="Edit habit"
        >
          <Pencil size={13} />
        </button>
      </div>

      {open && (
        <div className="mt-3 animate-[fadeIn_0.15s_ease-out] border-t border-hairline pt-3">
          <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-soft">
            <span className="flex items-center gap-1">
              <Trophy size={11} /> Longest streak {habit.stats?.longestStreak ?? 0} d
            </span>
            <span>Total {habit.stats?.totalCompletions ?? 0}</span>
            {habit.stats?.lastCompletedOn && <span>Last {habit.stats.lastCompletedOn}</span>}
          </div>
          <Heatmap
            days={data?.days ?? []}
            from={data?.from}
            to={data?.to}
            color={habit.color}
            onToggleDay={(date) => toggle(date)}
          />
        </div>
      )}
    </Card>
  )
}

function Stat({ icon: Icon, label, value, accent, progress }) {
  return (
    <Card
      className={cn(
        'p-3 transition-colors',
        accent ? 'border-accent/25 bg-accent-subtle' : 'hover:border-hairline-strong',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className={cn('text-lg font-semibold tabular-nums', accent ? 'text-accent' : 'text-ink')}>
          {value}
        </div>
        {Icon && <Icon size={14} className={accent ? 'text-accent' : 'text-muted-soft'} />}
      </div>
      <div className="mt-0.5 text-[11px] text-muted">{label}</div>
      {progress != null && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-strong">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${Math.min(100, Math.max(0, progress))}%`,
              background: accent ? 'var(--accent)' : 'var(--muted-soft)',
            }}
          />
        </div>
      )}
    </Card>
  )
}
