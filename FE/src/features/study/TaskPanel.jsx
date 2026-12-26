import { useMemo, useState } from 'react'
import { Check, ChevronDown, Crosshair, Plus, Timer, Trash2 } from 'lucide-react'
import { isToday } from 'date-fns'
import { Card, CardHeader } from '../../components/ui/Card'
import { Spinner } from '../../components/ui/Spinner'
import { cn } from '../../lib/cn'
import { useStudyTimer } from '../../context/StudyTimerContext'
import { flattenTree, useStudyTasks, useTopicTree } from './hooks'

export function TaskPanel() {
  const { items, isLoading, create, update, remove, creating } = useStudyTasks()
  const t = useStudyTimer()
  const [title, setTitle] = useState('')
  const [est, setEst] = useState(1)
  const [showDone, setShowDone] = useState(false)
  const [error, setError] = useState('')
  const { tree } = useTopicTree()
  const paths = useMemo(() => new Map(flattenTree(tree).map((f) => [f.id, f.path.join(' › ')])), [tree])

  const activeId = t.timer.session?.activeTaskId
  const open = items.filter((x) => !x.done)
  const doneToday = items.filter((x) => x.done && x.doneAt && isToday(new Date(x.doneAt)))
  const doneOlder = items.filter((x) => x.done && !(x.doneAt && isToday(new Date(x.doneAt))))

  const add = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setError('')
    try {
      await create({
        title: title.trim(),
        estimatePomodoros: Number(est) || 1,
        subject: t.timer.session?.subject || undefined,
        topic: t.timer.session?.topicRef || undefined,
      })
      setTitle('')
      setEst(1)
    } catch (err) {
      setError(err?.message || 'Could not add task')
    }
  }

  const toggle = async (task) => {
    const next = !task.done
    await update({ id: task.id, data: { done: next } })
    t.recordTaskDone(task, next) // attaches to the running session, if any
    if (next && activeId === task.id) t.updateSession({ activeTaskId: null })
  }

  return (
    <Card>
      <CardHeader
        title="Study tasks"
        subtitle={t.timer.session ? 'Ticking a task now logs it to this session' : 'Plan what you will get done'}
      />
      <form onSubmit={add} className="flex gap-2 border-b border-hairline p-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task, e.g. Revise joins in SQL"
          aria-label="New task"
          className="h-9 min-w-0 flex-1 rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-[13px] text-ink outline-none placeholder:text-muted-soft focus-visible:border-accent"
        />
        <label className="flex h-9 items-center gap-1 rounded-xl border border-hairline-strong bg-surface-strong/60 px-2 text-[12px] text-muted" title="Estimated pomodoros">
          <Timer size={13} />
          <input
            type="number"
            min={1}
            max={50}
            value={est}
            onChange={(e) => setEst(e.target.value)}
            aria-label="Estimated pomodoros"
            className="w-8 bg-transparent text-ink outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={creating || !title.trim()}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-accent text-accent-contrast disabled:opacity-40"
          aria-label="Add task"
        >
          <Plus size={16} />
        </button>
      </form>
      {error && <p className="px-3 pt-2 text-[12px] text-danger">{error}</p>}

      {isLoading ? (
        <div className="grid place-items-center py-10"><Spinner /></div>
      ) : (
        <div className="p-2">
          {open.length === 0 && (
            <p className="px-2 py-6 text-center text-[13px] text-muted">No open tasks. Add one above.</p>
          )}
          <ul className="space-y-1">
            {open.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                path={paths.get(task.topic)}
                active={activeId === task.id}
                canFocus={!!t.timer.session}
                onToggle={() => toggle(task)}
                onFocus={() => t.updateSession({ activeTaskId: activeId === task.id ? null : task.id })}
                onDelete={() => remove(task.id)}
              />
            ))}
          </ul>

          {doneToday.length > 0 && (
            <>
              <p className="mt-3 px-2 text-[11px] font-medium uppercase tracking-wide text-muted">
                Done today · {doneToday.length}
              </p>
              <ul className="mt-1 space-y-1">
                {doneToday.map((task) => (
                  <TaskRow key={task.id} task={task} path={paths.get(task.topic)} onToggle={() => toggle(task)} onDelete={() => remove(task.id)} />
                ))}
              </ul>
            </>
          )}

          {doneOlder.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowDone((v) => !v)}
                className="mt-3 flex items-center gap-1 px-2 text-[11px] font-medium uppercase tracking-wide text-muted hover:text-ink"
              >
                <ChevronDown size={12} className={cn('transition-transform', showDone && 'rotate-180')} />
                Earlier completed · {doneOlder.length}
              </button>
              {showDone && (
                <ul className="mt-1 space-y-1">
                  {doneOlder.map((task) => (
                    <TaskRow key={task.id} task={task} path={paths.get(task.topic)} onToggle={() => toggle(task)} onDelete={() => remove(task.id)} />
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </Card>
  )
}

function TaskRow({ task, path, active, canFocus, onToggle, onFocus, onDelete }) {
  const over = task.pomodorosDone > task.estimatePomodoros
  return (
    <li
      className={cn(
        'group flex items-center gap-2 rounded-md px-2 py-1.5',
        active ? 'bg-accent/10 ring-1 ring-inset ring-accent/40' : 'hover:bg-surface-hover',
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.done ? `Mark "${task.title}" not done` : `Mark "${task.title}" done`}
        onClick={onToggle}
        className={cn(
          'grid h-[18px] w-[18px] shrink-0 place-items-center rounded border transition-colors',
          task.done ? 'border-accent bg-accent text-accent-contrast' : 'border-hairline-strong hover:border-accent',
        )}
      >
        {task.done && <Check size={12} strokeWidth={3} />}
      </button>
      <div className="min-w-0 flex-1">
        <div className={cn('truncate text-[13px]', task.done ? 'text-muted line-through' : 'text-ink')}>{task.title}</div>
        <div className="flex min-w-0 items-center gap-2 text-[11px] text-muted-soft">
          {path ? (
            <span className="truncate" title={path}>{path}</span>
          ) : (
            task.subject && <span>{task.subject}</span>
          )}
          <span className={cn('tabular-nums', over && 'text-warning')}>
            🍅 {task.pomodorosDone}/{task.estimatePomodoros}
          </span>
          {active && <span className="font-medium text-accent">· focusing</span>}
        </div>
      </div>
      {!task.done && canFocus && (
        <button
          type="button"
          onClick={onFocus}
          title={active ? 'Stop focusing on this task' : 'Focus on this task — finished pomodoros count toward it'}
          aria-label={active ? 'Stop focusing on this task' : 'Focus on this task'}
          className={cn(
            'rounded p-1 transition-opacity',
            active ? 'text-accent' : 'text-muted opacity-100 hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100',
          )}
        >
          <Crosshair size={14} />
        </button>
      )}
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete "${task.title}"`}
        className="rounded p-1 text-muted opacity-100 hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        <Trash2 size={14} />
      </button>
    </li>
  )
}
