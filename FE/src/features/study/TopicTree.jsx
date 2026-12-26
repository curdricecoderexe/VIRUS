import { useMemo, useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import {
  BookTemplate,
  Check,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  FolderTree,
  ListPlus,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Spinner } from '../../components/ui/Spinner'
import { Textarea } from '../../components/ui/Textarea'
import { cn } from '../../lib/cn'
import { useStudyTimer } from '../../context/StudyTimerContext'
import { flattenTree, topicMeta, useStudyTasks, useTopicTree } from './hooks'
import { TEMPLATES } from './templates'
import { fmtDuration } from './timerEngine'
import { EmptyCard } from '../../components/ui/EmptyCard'
import { TopicMap } from './TopicMap'

const OPEN_KEY = 'pos.study.topics.open.v1'
const VIEW_KEY = 'pos.study.topics.view'
const loadOpen = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(OPEN_KEY) || '[]'))
  } catch {
    return new Set()
  }
}

/** "1h 20m / 3h" style label; target 0 means no plan. */
function timeLabel(minutes, target) {
  const spent = minutes ? fmtDuration(minutes * 60) : '0m'
  return target ? `${spent} / ${fmtDuration(target * 60)}` : spent
}

export function TopicTree({ onStudy }) {
  const { tree, isLoading, create, update, remove, importNodes, importing } = useTopicTree()
  const tasksApi = useStudyTasks()
  const timer = useStudyTimer()
  const flat = useMemo(() => flattenTree(tree), [tree])
  const [open, setOpenState] = useState(loadOpen)
  const [newRoot, setNewRoot] = useState('')
  const [adding, setAdding] = useState(null) // { id, kind: 'topic' | 'task' }
  const [editing, setEditing] = useState(null) // flat entry
  const [showTemplates, setShowTemplates] = useState(false)
  const [error, setError] = useState('')
  const [view, setViewState] = useState(() => (localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'map'))
  const setView = (v) => {
    setViewState(v)
    localStorage.setItem(VIEW_KEY, v)
  }

  const setOpen = (next) => {
    setOpenState(next)
    localStorage.setItem(OPEN_KEY, JSON.stringify([...next]))
  }
  const toggle = (id) => {
    const next = new Set(open)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setOpen(next)
  }
  const expandAll = () => setOpen(new Set(flat.filter((f) => f.node.children.length || f.node.tasks.length).map((f) => f.id)))
  const collapseAll = () => setOpen(new Set())

  const run = async (fn) => {
    setError('')
    try {
      await fn()
    } catch (err) {
      setError(err?.message || 'Something went wrong')
    }
  }

  const addRoot = (e) => {
    e.preventDefault()
    if (!newRoot.trim()) return
    run(async () => {
      await create({ name: newRoot.trim() })
      setNewRoot('')
    })
  }

  const applyTemplate = (tpl) =>
    run(async () => {
      // Merge into an existing subject of the same name instead of duplicating it.
      const existing = tree.find((r) => r.name.toLowerCase() === tpl.root.name.toLowerCase())
      if (existing) {
        await importNodes({ parent: existing.id, nodes: tpl.root.children })
        setOpen(new Set([...open, existing.id]))
      } else {
        await importNodes({ nodes: [tpl.root] })
      }
      setShowTemplates(false)
    })

  const studyNow = (entry) => {
    const meta = topicMeta(entry)
    if (timer.timer.session) timer.updateSession(meta)
    else timer.start(meta)
    onStudy?.()
  }

  if (isLoading) {
    return (
      <div className="grid place-items-center py-16">
        <Spinner />
      </div>
    )
  }

  const activeRef = timer.timer.session?.topicRef
  const mapActions = {
    onStudy: studyNow,
    onEdit: (entry) => setEditing(entry),
    onToggleDone: (n) => run(() => update({ id: n.id, data: { done: !n.done } })),
    onDelete: (n) =>
      window.confirm(
        `Delete "${n.name}"${n.children.length ? ' and all its subtopics' : ''}? Tasks and study history are kept, just unlinked.`,
      ) && run(() => remove(n.id)),
    onAddChild: (parent, name, targetMinutes) => run(() => create({ name, parent: parent.id, targetMinutes })),
    onAddTask: (n, title, subject) => run(() => tasksApi.create({ title, topic: n.id, subject })),
    onToggleTask: (t) =>
      run(async () => {
        await tasksApi.update({ id: t.id, data: { done: !t.done } })
        timer.recordTaskDone(t, !t.done)
      }),
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={addRoot} className="flex min-w-0 flex-1 gap-2">
          <input
            value={newRoot}
            onChange={(e) => setNewRoot(e.target.value)}
            placeholder="New subject, e.g. DSA"
            aria-label="New subject"
            className="h-9 min-w-0 flex-1 rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-[13px] text-ink outline-none placeholder:text-muted-soft focus-visible:border-accent sm:max-w-xs"
          />
          <Button type="submit" size="md" disabled={!newRoot.trim()}>
            <Plus size={15} /> Subject
          </Button>
        </form>
        <Button variant="secondary" onClick={() => setShowTemplates(true)}>
          <BookTemplate size={15} /> Templates
        </Button>
        {flat.length > 0 && (
          <div className="flex rounded-xl border border-hairline-strong bg-surface-strong/60 p-0.5" role="tablist" aria-label="Topic view">
            {[
              ['map', 'Map'],
              ['list', 'List'],
            ].map(([v, label]) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={cn(
                  'rounded-lg px-3 py-1 text-[12.5px] transition-colors',
                  view === v ? 'bg-accent text-accent-contrast shadow' : 'text-muted hover:text-ink',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {flat.length > 0 && view === 'list' && (
          <>
            <Button variant="ghost" size="icon" onClick={expandAll} aria-label="Expand all" title="Expand all">
              <ChevronsUpDown size={16} />
            </Button>
            <Button variant="ghost" size="icon" onClick={collapseAll} aria-label="Collapse all" title="Collapse all">
              <ChevronsDownUp size={16} />
            </Button>
          </>
        )}
      </div>
      {error && <p className="text-[13px] text-danger">{error}</p>}

      {tree.length === 0 ? (
        <EmptyCard seed="topictree-0">
          <FolderTree size={24} className="text-muted-soft" />
          <div>
            <p className="text-[13px] text-ink">Map a subject as a tree of topics and subtopics.</p>
            <p className="mt-1 text-[12px] text-muted">
              Every node tracks time studied vs. planned and its tasks — rolled up to the parent.
            </p>
          </div>
          <Button variant="secondary" onClick={() => setShowTemplates(true)}>
            <BookTemplate size={15} /> Start from a template
          </Button>
        </EmptyCard>
      ) : view === 'map' ? (
        <TopicMap tree={tree} activeRef={activeRef} actions={mapActions} />
      ) : (
        <div className="space-y-3">
          {tree.map((root) => (
            <Card key={root.id} className="overflow-hidden">
              <Node
                node={root}
                depth={0}
                path={[root.name]}
                rootName={root.name}
                open={open}
                toggle={toggle}
                activeRef={activeRef}
                adding={adding}
                setAdding={setAdding}
                onEdit={(entry) => setEditing(entry)}
                onStudy={studyNow}
                onToggleDone={(n) => run(() => update({ id: n.id, data: { done: !n.done } }))}
                onDelete={(n) =>
                  window.confirm(
                    `Delete "${n.name}"${n.children.length ? ' and all its subtopics' : ''}? Tasks and study history are kept, just unlinked.`,
                  ) && run(() => remove(n.id))
                }
                onAddChild={(parent, name, targetMinutes) =>
                  run(async () => {
                    await create({ name, parent: parent.id, targetMinutes })
                    setOpen(new Set([...open, parent.id]))
                  })
                }
                onAddTask={(n, title) =>
                  run(async () => {
                    await tasksApi.create({ title, topic: n.id, subject: root.name })
                    setOpen(new Set([...open, n.id]))
                  })
                }
                onToggleTask={(t) =>
                  run(async () => {
                    await tasksApi.update({ id: t.id, data: { done: !t.done } })
                    timer.recordTaskDone(t, !t.done)
                  })
                }
              />
            </Card>
          ))}
        </div>
      )}

      <Modal open={showTemplates} onClose={() => setShowTemplates(false)} title="Start from a template">
        <div className="space-y-2 p-4">
          {TEMPLATES.map((tpl) => {
            const count = flattenTree([tpl.root]).length - 1
            const exists = tree.some((r) => r.name.toLowerCase() === tpl.root.name.toLowerCase())
            return (
              <button
                key={tpl.id}
                type="button"
                disabled={importing}
                onClick={() => applyTemplate(tpl)}
                className="flex w-full items-center justify-between rounded-md border border-hairline-strong bg-surface px-3 py-2.5 text-left hover:border-accent disabled:opacity-50"
              >
                <span>
                  <span className="block text-[13px] font-medium text-ink">{tpl.label}</span>
                  <span className="block text-[11px] text-muted">
                    {count} topics · {tpl.root.children.map((c) => c.name).slice(0, 4).join(', ')}…
                  </span>
                </span>
                <span className="shrink-0 text-[11px] text-muted">{exists ? 'Merge into existing' : 'Add'}</span>
              </button>
            )
          })}
          <p className="pt-1 text-[11px] text-muted-soft">Templates are a starting point — rename, delete or add anything after.</p>
        </div>
      </Modal>

      {editing && (
        <EditTopic
          entry={editing}
          flat={flat}
          onClose={() => setEditing(null)}
          onSave={(data) =>
            run(async () => {
              await update({ id: editing.id, data })
              setEditing(null)
            })
          }
        />
      )}
    </div>
  )
}

function Node({ node, depth, path, rootName, open, toggle, activeRef, adding, setAdding, ...actions }) {
  const isOpen = open.has(node.id)
  const hasKids = node.children.length > 0 || node.tasks.length > 0
  const pct = node.totalTargetMinutes ? Math.min(100, Math.round((node.totalMinutes / node.totalTargetMinutes) * 100)) : null
  const isActive = activeRef === node.id
  const entry = { id: node.id, name: node.name, depth, path, rootName, node }
  const addKind = adding?.id === node.id ? adding.kind : null

  return (
    <div className={cn(depth > 0 && 'ml-4 border-l border-hairline pl-2 sm:ml-5 sm:pl-3')}>
      <div
        className={cn(
          'group flex items-center gap-2 py-2 pr-3',
          depth === 0 ? 'bg-surface-strong/40 pl-3' : 'pl-1',
          isActive && 'bg-accent/10',
        )}
      >
        <button
          type="button"
          onClick={() => toggle(node.id)}
          disabled={!hasKids}
          aria-label={isOpen ? `Collapse ${node.name}` : `Expand ${node.name}`}
          aria-expanded={hasKids ? isOpen : undefined}
          className="grid h-5 w-5 shrink-0 place-items-center rounded text-muted hover:text-ink disabled:opacity-0"
        >
          <ChevronRight size={14} className={cn('transition-transform', isOpen && 'rotate-90')} />
        </button>

        <button
          type="button"
          role="checkbox"
          aria-checked={node.done}
          aria-label={node.done ? `Mark ${node.name} not done` : `Mark ${node.name} done`}
          onClick={() => actions.onToggleDone(node)}
          className={cn(
            'grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors',
            node.done ? 'border-success bg-success text-white' : 'border-hairline-strong hover:border-success',
          )}
        >
          {node.done && <Check size={10} strokeWidth={3} />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span
              className={cn(
                'truncate',
                depth === 0 ? 'text-[14px] font-semibold' : 'text-[13px]',
                node.done ? 'text-muted line-through' : 'text-ink',
              )}
            >
              {node.name}
            </span>
            {isActive && <span className="shrink-0 text-[11px] font-medium text-accent">studying now</span>}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted">
            <span className="tabular-nums" title="Studied / planned (including subtopics)">
              ⏱ {timeLabel(node.totalMinutes, node.totalTargetMinutes)}
            </span>
            {node.tasksTotal > 0 && (
              <span className="tabular-nums">
                ✓ {node.tasksDone}/{node.tasksTotal} tasks
              </span>
            )}
            {node.topicsTotal > 0 && (
              <span className="tabular-nums">
                {node.topicsDone}/{node.topicsTotal} topics done
              </span>
            )}
            {node.lastStudiedAt && (
              <span className="hidden sm:inline">last {formatDistanceToNow(new Date(node.lastStudiedAt), { addSuffix: true })}</span>
            )}
          </div>
        </div>

        {pct !== null && (
          <div className="hidden w-28 shrink-0 sm:block" title={`${pct}% of planned time`}>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
              <div
                className={cn('h-full rounded-full', pct >= 100 ? 'bg-success' : 'bg-accent')}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-0.5 text-right text-[10px] tabular-nums text-muted-soft">{pct}%</div>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <IconBtn label={`Study ${node.name} now`} onClick={() => actions.onStudy(entry)} className="text-accent">
            <Play size={14} />
          </IconBtn>
          <IconBtn label={`Add subtopic to ${node.name}`} onClick={() => setAdding({ id: node.id, kind: 'topic' })}>
            <Plus size={14} />
          </IconBtn>
          <IconBtn label={`Add task to ${node.name}`} onClick={() => setAdding({ id: node.id, kind: 'task' })}>
            <ListPlus size={14} />
          </IconBtn>
          <IconBtn label={`Edit ${node.name}`} onClick={() => actions.onEdit(entry)}>
            <Pencil size={13} />
          </IconBtn>
          <IconBtn label={`Delete ${node.name}`} onClick={() => actions.onDelete(node)} className="hover:text-danger">
            <Trash2 size={13} />
          </IconBtn>
        </div>
      </div>

      {addKind && (
        <InlineAdd
          kind={addKind}
          depth={depth}
          onCancel={() => setAdding(null)}
          onSubmit={async (name, minutes) => {
            if (addKind === 'topic') await actions.onAddChild(node, name, minutes)
            else await actions.onAddTask(node, name)
            setAdding(null)
          }}
        />
      )}

      {isOpen && (
        <div className="pb-1">
          {node.tasks.map((t) => (
            <div key={t.id} className="ml-4 flex items-center gap-2 border-l border-dashed border-hairline py-1 pl-3 pr-3 sm:ml-5">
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
              <span className={cn('min-w-0 flex-1 truncate text-[12px]', t.done ? 'text-muted line-through' : 'text-ink-soft')}>
                {t.title}
              </span>
              <span className="shrink-0 text-[11px] tabular-nums text-muted-soft">
                🍅 {t.pomodorosDone}/{t.estimatePomodoros}
              </span>
            </div>
          ))}
          {node.children.map((c) => (
            <Node
              key={c.id}
              node={c}
              depth={depth + 1}
              path={[...path, c.name]}
              rootName={rootName}
              open={open}
              toggle={toggle}
              activeRef={activeRef}
              adding={adding}
              setAdding={setAdding}
              {...actions}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function IconBtn({ label, onClick, className, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn('grid h-7 w-7 place-items-center rounded text-muted hover:bg-surface-hover hover:text-ink', className)}
    >
      {children}
    </button>
  )
}

function InlineAdd({ kind, depth, onCancel, onSubmit }) {
  const [name, setName] = useState('')
  const [minutes, setMinutes] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    try {
      await onSubmit(name.trim(), minutes ? Math.max(0, Math.round(Number(minutes))) : 0)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      onSubmit={submit}
      className={cn('flex flex-wrap items-center gap-2 py-2 pr-3', depth === 0 ? 'pl-10' : 'ml-5 pl-6')}
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
    >
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={kind === 'topic' ? 'Subtopic name' : 'Task, e.g. Solve 5 problems'}
        aria-label={kind === 'topic' ? 'Subtopic name' : 'Task title'}
        className="h-8 min-w-0 flex-1 rounded-xl border border-hairline-strong bg-surface-strong/60 px-2.5 text-[13px] text-ink outline-none placeholder:text-muted-soft focus-visible:border-accent"
      />
      {kind === 'topic' && (
        <input
          type="number"
          min={0}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          placeholder="Plan (min)"
          aria-label="Planned minutes"
          className="h-8 w-28 rounded-xl border border-hairline-strong bg-surface-strong/60 px-2.5 text-[13px] text-ink outline-none placeholder:text-muted-soft focus-visible:border-accent"
        />
      )}
      <Button type="submit" size="sm" loading={busy} disabled={!name.trim()}>
        Add {kind === 'topic' ? 'subtopic' : 'task'}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
        Cancel
      </Button>
    </form>
  )
}

function EditTopic({ entry, flat, onClose, onSave }) {
  const n = entry.node
  const [form, setForm] = useState({
    name: n.name,
    targetMinutes: n.targetMinutes || '',
    notes: n.notes || '',
    parent: n.parent || '',
  })
  // Can't move a node under itself or its own descendants.
  const blocked = new Set(flattenTree([n]).map((f) => f.id))
  const parents = flat.filter((f) => !blocked.has(f.id))
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  return (
    <Modal open onClose={onClose} title={`Edit “${n.name}”`}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSave({
            name: form.name.trim() || n.name,
            targetMinutes: form.targetMinutes === '' ? 0 : Math.max(0, Math.round(Number(form.targetMinutes))),
            notes: form.notes,
            parent: form.parent || null,
          })
        }}
      >
        <div className="space-y-3 p-4">
          <Input label="Name" value={form.name} onChange={(e) => set('name', e.target.value)} />
          <Input
            label="Planned time (minutes)"
            type="number"
            min={0}
            value={form.targetMinutes}
            onChange={(e) => set('targetMinutes', e.target.value)}
            hint={`Studied so far: ${fmtDuration(n.ownMinutes * 60)} directly · ${fmtDuration(n.totalMinutes * 60)} incl. subtopics`}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="topic-parent" className="text-[13px] font-medium text-ink-soft">Parent</label>
            <select
              id="topic-parent"
              value={form.parent}
              onChange={(e) => set('parent', e.target.value)}
              className="h-10 rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-sm text-ink outline-none focus-visible:border-accent"
            >
              <option value="">— None (make it a subject) —</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {'\u00A0\u00A0'.repeat(p.depth)}
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <Textarea label="Notes" rows={3} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </div>
        <div className="flex justify-end gap-2 border-t border-hairline px-4 py-3">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Modal>
  )
}
