import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, ListChecks } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { DynamicForm } from '../features/portfolio/DynamicForm'
import { useTasks } from '../features/tasks/hooks'
import { groupByDue, groupByProject, groupByStatus } from '../features/tasks/buckets'
import { useProjects } from '../features/projects/hooks'
import {
  taskFields,
  TASK_STATUS,
  PRIORITY,
  STATUS_META,
  PRIORITY_META,
} from '../features/projects/config'
import { cn } from '../lib/cn'
import { PageHero } from '../components/motion/PageHero'
import { EmptyCard } from '../components/ui/EmptyCard'

const GROUP_BY = [
  { value: 'due', label: 'Due date' },
  { value: 'project', label: 'Project' },
  { value: 'status', label: 'Status' },
]

function isOverdue(t) {
  if (!t.dueDate || t.status === 'DONE') return false
  const due = new Date(t.dueDate)
  due.setHours(23, 59, 59, 999)
  return due < new Date()
}

function fmtDue(d) {
  return new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function Tasks() {
  const [filters, setFilters] = useState({ status: '', priority: '', project: '' })
  const [groupBy, setGroupBy] = useState('due')
  const [showDone, setShowDone] = useState(false)
  const [search, setSearch] = useState('')
  const [quick, setQuick] = useState('')
  const [modal, setModal] = useState(null) // { task } | { new: true } | null

  const query = useMemo(() => {
    const q = {}
    if (filters.status) q.status = filters.status
    if (filters.priority) q.priority = filters.priority
    if (filters.project === '__standalone__') q.standalone = 'true'
    else if (filters.project) q.project = filters.project
    if (search.trim()) q.q = search.trim()
    return q
  }, [filters, search])

  const { items, isLoading, create, update, remove, busy } = useTasks(query)
  const projects = useProjects()
  const projectName = (id) => projects.items.find((p) => p.id === id)?.name
  const projectColor = (id) => projects.items.find((p) => p.id === id)?.color || 'var(--accent)'

  const visible = showDone ? items : items.filter((t) => t.status !== 'DONE')
  const openCount = items.filter((t) => t.status !== 'DONE').length

  const groups = useMemo(() => {
    if (groupBy === 'project') return groupByProject(visible, projectName)
    if (groupBy === 'status') return groupByStatus(visible, TASK_STATUS, STATUS_META)
    return groupByDue(visible)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, groupBy, projects.items])

  const modalFields = useMemo(() => {
    const projectField = {
      name: 'project',
      label: 'Project',
      type: 'select',
      options: [
        { value: '', label: 'Standalone (no project)' },
        ...projects.items.map((p) => ({ value: p.id, label: p.name })),
      ],
    }
    return [taskFields[0], taskFields[1], taskFields[2], projectField, ...taskFields.slice(3)]
  }, [projects.items])

  const addQuick = async () => {
    const title = quick.trim()
    if (!title) return
    setQuick('')
    await create({ title, status: 'TODO' })
  }

  const submitModal = async (data) => {
    if (modal?.task) await update({ id: modal.task.id, data })
    else await create(data)
    setModal(null)
  }

  const toggleDone = (t) =>
    update({ id: t.id, data: { status: t.status === 'DONE' ? 'TODO' : 'DONE' } })

  return (
    <div className="space-y-5">
      <PageHero
        page="tasks"
        eyebrow="Work"
        title="Get it"
        accent="done"
        subtitle={<>{openCount} open task{openCount === 1 ? '' : 's'} across every project and standalone.</>}
        actions={
          <>
            <Button size="sm" onClick={() => setModal({ new: true })}>
            <Plus size={14} /> New task
            </Button>
          </>
        }
      />

      {/* Quick add */}
      <div className="flex gap-2">
        <input
          value={quick}
          onChange={(e) => setQuick(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addQuick()}
          placeholder="Quick add a task — press Enter"
          className="h-10 flex-1 rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-sm text-ink placeholder:text-muted-soft outline-none focus-visible:border-accent"
        />
        <Button size="sm" variant="secondary" onClick={addQuick} loading={busy}>
          Add
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Filter
          value={filters.status}
          onChange={(v) => setFilters((f) => ({ ...f, status: v }))}
          all="All statuses"
          options={TASK_STATUS.map((s) => ({ value: s, label: STATUS_META[s].label }))}
        />
        <Filter
          value={filters.priority}
          onChange={(v) => setFilters((f) => ({ ...f, priority: v }))}
          all="Any priority"
          options={PRIORITY.map((p) => ({ value: p, label: PRIORITY_META[p].label }))}
        />
        <Filter
          value={filters.project}
          onChange={(v) => setFilters((f) => ({ ...f, project: v }))}
          all="All projects"
          options={[
            { value: '__standalone__', label: 'Standalone only' },
            ...projects.items.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
        <span className="mx-1 h-5 w-px bg-hairline" />
        <span className="text-[12px] text-muted-soft">Group by</span>
        <Filter value={groupBy} onChange={setGroupBy} options={GROUP_BY} />
        <label className="flex cursor-pointer items-center gap-1.5 text-[12px] text-muted">
          <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />
          Show done
        </label>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search…"
          className="ml-auto h-8 w-40 rounded-xl border border-hairline-strong bg-surface-strong/60 px-2.5 text-[13px] text-ink placeholder:text-muted-soft outline-none focus-visible:border-accent"
        />
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-16">
          <Spinner />
        </div>
      ) : groups.length === 0 ? (
        <EmptyCard seed="tasks-0">
          <ListChecks size={22} className="text-muted-soft" />
          <p className="text-[13px] text-muted">
            {items.length ? 'No tasks match these filters.' : 'No tasks yet — add one above.'}
          </p>
        </EmptyCard>
      ) : (
        <div className="space-y-5">
          {groups.map((g) => (
            <div key={g.label}>
              <div className="mb-1.5 flex items-center gap-2 text-[12px] font-semibold text-ink">
                {g.label}
                <span className="text-muted-soft">{g.tasks.length}</span>
              </div>
              <Card className="divide-y divide-hairline">
                {g.tasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-surface-hover"
                  >
                    <input
                      type="checkbox"
                      checked={t.status === 'DONE'}
                      onChange={() => toggleDone(t)}
                      className="shrink-0"
                      aria-label="Toggle done"
                    />
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: PRIORITY_META[t.priority]?.color }}
                      title={PRIORITY_META[t.priority]?.label}
                    />
                    <button
                      onClick={() => setModal({ task: t })}
                      className="min-w-0 flex-1 truncate text-left text-[13px] text-ink"
                    >
                      <span className={cn(t.status === 'DONE' && 'text-muted-soft line-through')}>
                        {t.title}
                      </span>
                    </button>
                    {t.tags?.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="hidden shrink-0 rounded bg-surface-strong px-1.5 py-0.5 text-[10px] text-muted sm:inline"
                      >
                        {tag}
                      </span>
                    ))}
                    {t.project && groupBy !== 'project' && (
                      <Link
                        to={`/projects/${t.project}`}
                        className="hidden shrink-0 items-center gap-1 text-[11px] text-muted hover:text-ink sm:flex"
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ background: projectColor(t.project) }}
                        />
                        {projectName(t.project) || 'project'}
                      </Link>
                    )}
                    {t.dueDate && (
                      <span
                        className={cn(
                          'shrink-0 text-[11px]',
                          isOverdue(t) ? 'text-danger' : 'text-muted-soft',
                        )}
                      >
                        {fmtDue(t.dueDate)}
                      </span>
                    )}
                  </div>
                ))}
              </Card>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal?.task ? 'Edit task' : 'New task'}
        size="lg"
      >
        {modal && (
          <DynamicForm
            fields={modalFields}
            initial={modal.task || { status: 'TODO' }}
            onSubmit={submitModal}
            onCancel={() => setModal(null)}
            busy={busy}
            submitLabel={modal.task ? 'Save' : 'Create task'}
          />
        )}
        {modal?.task && (
          <div className="mt-3 border-t border-hairline pt-3">
            <button
              onClick={async () => {
                if (confirm('Delete this task?')) {
                  await remove(modal.task.id)
                  setModal(null)
                }
              }}
              className="text-[12px] text-danger hover:underline"
            >
              Delete task
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}

function Filter({ value, onChange, options, all }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 rounded-xl border border-hairline-strong bg-surface-strong/60 px-2 text-[12px] text-ink outline-none focus-visible:border-accent"
    >
      {all && <option value="">{all}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}
