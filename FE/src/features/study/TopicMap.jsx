import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { Check, ListPlus, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { RadialMap } from '../../components/RadialMap'
import { cn } from '../../lib/cn'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import { fmtDuration } from './timerEngine'

const dur = (min) => (min ? fmtDuration(min * 60) : '0m')
const pctOf = (n) => (n.totalTargetMinutes ? Math.min(100, Math.round(((n.totalMinutes || 0) / n.totalTargetMinutes) * 100)) : null)

const normalize = (t) => ({
  id: t.id,
  name: t.name,
  done: !!t.done,
  value: t.totalMinutes || 0,
  target: t.totalTargetMinutes || 0,
  progress: t.done ? 100 : pctOf(t),
  raw: t,
  children: (t.children || []).map(normalize),
})

/**
 * Syllabus as a radial map: subjects near the centre, topics branching out,
 * a strip per end topic (dots = studied, dashed outline = planned).
 */
export function TopicMap({ tree, activeRef, actions }) {
  const roots = useMemo(() => tree.map(normalize), [tree])
  const totals = useMemo(() => {
    const spent = tree.reduce((s, r) => s + (r.totalMinutes || 0), 0)
    const plan = tree.reduce((s, r) => s + (r.totalTargetMinutes || 0), 0)
    const count = (n) => 1 + (n.children || []).reduce((s, c) => s + count(c), 0)
    return { spent, plan, topics: tree.reduce((s, r) => s + count(r), 0) }
  }, [tree])
  const entryFor = (n) => ({ id: n.id, name: n.name, depth: n.depth, path: n.path, rootName: n.root.name, node: n.raw })

  return (
    <RadialMap
      roots={roots}
      activeId={activeRef}
      hub={{ title: dur(totals.spent), label: 'STUDIED' }}
      describe={(n) =>
        `⏱ ${dur(n.raw.totalMinutes)}${n.raw.totalTargetMinutes ? ` / ${dur(n.raw.totalTargetMinutes)}` : ''}${
          n.raw.tasksTotal ? ` · ✓ ${n.raw.tasksDone}/${n.raw.tasksTotal} tasks` : ''
        }`
      }
      rootCaption={(n) => {
        const p = pctOf(n.raw)
        return `${dur(n.raw.totalMinutes)}${p !== null ? ` · ${p}%` : ''} · ${n.raw.topicsTotal || 0} topics`
      }}
      renderPanel={(selected, { pick, layout }) => (
        <DetailPanel
          key={selected?.id || 'overview'}
          layout={layout}
          selected={selected}
          totals={totals}
          activeRef={activeRef}
          onPick={pick}
          actions={actions}
          entryFor={entryFor}
        />
      )}
    />
  )
}

function DetailPanel({ layout, selected, totals, activeRef, onPick, actions, entryFor }) {
  const [sub, setSub] = useState('')
  const [mins, setMins] = useState('')
  const [task, setTask] = useState('')
  const root = useRef(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion() || !root.current) return undefined
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-pin]', { opacity: 0, x: 18 }, { opacity: 1, x: 0, duration: 0.7, stagger: 0.04, ease: 'expo.out', clearProps: 'transform' })
    }, root)
    return () => ctx.revert()
  }, [])

  if (!selected) {
    const overall = totals.plan ? Math.min(100, Math.round((totals.spent / totals.plan) * 100)) : null
    return (
      <aside ref={root} className="glass-panel h-fit rounded-[22px] border border-hairline bg-surface p-5" data-no-reveal>
        <p data-pin className="eyebrow">Syllabus map</p>
        <h3 data-pin className="mt-1 font-display text-[26px] leading-tight text-ink">
          Everything you&apos;re <em className="text-accent">learning</em>
        </h3>
        <p data-pin className="mt-1 text-[13px] text-accent">
          {dur(totals.spent)} studied{totals.plan ? ` of ${dur(totals.plan)} planned` : ''} · {totals.topics} topics
        </p>
        {overall !== null && (
          <div data-pin className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-strong">
            <div className="h-full rounded-full bg-accent" style={{ width: `${overall}%` }} />
          </div>
        )}
        <p data-pin className="mt-4 rounded-xl border border-hairline bg-surface-strong/40 p-3 text-[11.5px] leading-relaxed text-muted">
          Each strip on the outer ring is a topic: <span className="text-ink">dots</span> are time studied, the{' '}
          <span className="text-ink">dashed outline</span> is time planned. Rings around a node show progress; green means done.
        </p>
        <p data-pin className="mt-5 text-[11.5px] font-medium text-muted">Subjects</p>
        <ul className="mt-1 divide-y divide-hairline">
          {layout.roots.map((r) => {
            const pct = pctOf(r.raw)
            return (
              <li key={r.id} data-pin>
                <button type="button" onClick={() => onPick(r.id)} className="flex w-full items-center gap-3 py-2.5 text-left hover:text-accent">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] text-ink">{r.name}</span>
                    <span className="block text-[11px] text-muted">
                      {r.raw.topicsDone || 0}/{r.raw.topicsTotal || 0} topics done{pct !== null ? ` · ${pct}%` : ''}
                    </span>
                  </span>
                  <span className="text-[12px] tabular-nums text-muted">{dur(r.raw.totalMinutes)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </aside>
    )
  }

  const n = selected.raw
  const pct = pctOf(n)
  const studying = activeRef === selected.id
  return (
    <aside ref={root} className="glass-panel h-fit max-h-[min(80vh,820px)] overflow-y-auto rounded-[22px] border border-hairline bg-surface p-5" data-no-reveal>
      <p data-pin className="eyebrow">
        {selected.depth === 0 ? 'Subject' : selected.leaf ? 'Topic' : `Level ${selected.depth} topic`}
        {studying && <span className="ml-2 text-accent">· studying now</span>}
      </p>
      <h3 data-pin className={cn('mt-1 font-display text-[26px] leading-tight', n.done ? 'text-muted line-through' : 'text-ink')}>
        {selected.name}
      </h3>
      <p data-pin className="mt-1 text-[13px] text-accent">
        {dur(n.totalMinutes)} studied{n.totalTargetMinutes ? ` · ${dur(n.totalTargetMinutes)} planned` : ''}
      </p>
      {pct !== null && (
        <div data-pin className="mt-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
            <div className={cn('h-full rounded-full', pct >= 100 ? 'bg-success' : 'bg-accent')} style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-right text-[10.5px] tabular-nums text-muted-soft">{pct}% of planned time</p>
        </div>
      )}
      <div data-pin className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-muted">
        {n.tasksTotal > 0 && <span>✓ {n.tasksDone}/{n.tasksTotal} tasks</span>}
        {n.topicsTotal > 0 && <span>{n.topicsDone}/{n.topicsTotal} subtopics done</span>}
        {n.lastStudiedAt && <span>last {formatDistanceToNow(new Date(n.lastStudiedAt), { addSuffix: true })}</span>}
      </div>

      <div data-pin className="mt-4 flex items-center gap-1.5">
        <Button size="sm" onClick={() => actions.onStudy(entryFor(selected))}>
          <Play size={13} /> Study now
        </Button>
        <Button size="sm" variant="secondary" onClick={() => actions.onToggleDone(n)}>
          <Check size={13} /> {n.done ? 'Undo' : 'Done'}
        </Button>
        <span className="flex-1" />
        <Button size="icon" variant="ghost" aria-label="Edit" title="Edit" onClick={() => actions.onEdit(entryFor(selected))}>
          <Pencil size={14} />
        </Button>
        <Button size="icon" variant="ghost" aria-label="Delete" title="Delete" className="hover:text-danger" onClick={() => actions.onDelete(n)}>
          <Trash2 size={14} />
        </Button>
      </div>

      {selected.children.length > 0 && (
        <>
          <p data-pin className="mt-5 text-[11.5px] font-medium text-muted">Subtopics</p>
          <ul className="mt-1 divide-y divide-hairline">
            {selected.children.map((c) => (
              <li key={c.id} data-pin>
                <button type="button" onClick={() => onPick(c.id)} className="flex w-full items-center gap-2 py-2 text-left hover:text-accent">
                  <span className={cn('h-2 w-2 shrink-0 rounded-full', c.raw.done ? 'bg-success' : 'border border-muted')} />
                  <span className={cn('min-w-0 flex-1 truncate text-[13.5px]', c.raw.done ? 'text-muted line-through' : 'text-ink')}>{c.name}</span>
                  <span className="text-[11.5px] tabular-nums text-muted">{dur(c.raw.totalMinutes)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {n.tasks?.length > 0 && (
        <>
          <p data-pin className="mt-5 text-[11.5px] font-medium text-muted">Tasks</p>
          <ul className="mt-1 space-y-1">
            {n.tasks.map((t) => (
              <li key={t.id} data-pin className="flex items-center gap-2 py-1">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={t.done}
                  aria-label={t.done ? `Mark "${t.title}" not done` : `Mark "${t.title}" done`}
                  onClick={() => actions.onToggleTask(t)}
                  className={cn(
                    'grid h-4 w-4 shrink-0 place-items-center rounded border',
                    t.done ? 'border-accent bg-accent text-accent-contrast' : 'border-hairline-strong hover:border-accent',
                  )}
                >
                  {t.done && <Check size={10} strokeWidth={3} />}
                </button>
                <span className={cn('min-w-0 flex-1 truncate text-[12.5px]', t.done ? 'text-muted line-through' : 'text-ink-soft')}>{t.title}</span>
                <span className="text-[11px] tabular-nums text-muted-soft">🍅 {t.pomodorosDone}/{t.estimatePomodoros}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <form
        data-pin
        className="mt-5 flex gap-1.5"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!sub.trim()) return
          await actions.onAddChild(n, sub.trim(), mins ? Math.max(0, Math.round(Number(mins))) : 0)
          setSub('')
          setMins('')
        }}
      >
        <input
          value={sub}
          onChange={(e) => setSub(e.target.value)}
          placeholder="Add subtopic"
          aria-label="Subtopic name"
          className="h-8 min-w-0 flex-1 rounded-xl border border-hairline-strong bg-surface-strong/60 px-2.5 text-[12.5px] text-ink outline-none placeholder:text-muted-soft focus:border-accent"
        />
        <input
          type="number"
          min="0"
          value={mins}
          onChange={(e) => setMins(e.target.value)}
          placeholder="min"
          aria-label="Planned minutes"
          className="h-8 w-16 rounded-xl border border-hairline-strong bg-surface-strong/60 px-2 text-[12.5px] text-ink outline-none placeholder:text-muted-soft focus:border-accent"
        />
        <Button type="submit" size="icon" variant="secondary" aria-label="Add subtopic" disabled={!sub.trim()}>
          <Plus size={14} />
        </Button>
      </form>
      <form
        data-pin
        className="mt-1.5 flex gap-1.5"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!task.trim()) return
          await actions.onAddTask(n, task.trim(), selected.root.name)
          setTask('')
        }}
      >
        <input
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder="Add task, e.g. Solve 5 problems"
          aria-label="Task title"
          className="h-8 min-w-0 flex-1 rounded-xl border border-hairline-strong bg-surface-strong/60 px-2.5 text-[12.5px] text-ink outline-none placeholder:text-muted-soft focus:border-accent"
        />
        <Button type="submit" size="icon" variant="secondary" aria-label="Add task" disabled={!task.trim()}>
          <ListPlus size={14} />
        </Button>
      </form>
    </aside>
  )
}
