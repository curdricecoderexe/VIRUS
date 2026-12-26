import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, Settings2 } from 'lucide-react'
import { cn } from '../lib/cn'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { DynamicForm } from '../features/portfolio/DynamicForm'
import { CollectionSection } from '../features/portfolio/CollectionSection'
import { ActivityFeed } from '../features/activity/ActivityFeed'
import { Board } from '../features/projects/Board'
import {
  useProject,
  useBoard,
  useMilestones,
  useProjectActivity,
  useProjectAnalytics,
} from '../features/projects/hooks'
import {
  projectFields,
  taskFields,
  milestoneFields,
  STATUS_META,
  PROJECT_STATUS_META,
  TASK_STATUS,
} from '../features/projects/config'

const TABS = ['Board', 'List', 'Milestones', 'Activity', 'Analytics', 'Settings']

export function ProjectDetail() {
  const { id } = useParams()
  const [tab, setTab] = useState('Board')
  const [taskModal, setTaskModal] = useState(null) // {task}|{status}|null
  const [editProject, setEditProject] = useState(false)

  const { project, counts, isLoading, isError, update, saving } = useProject(id)
  const b = useBoard(id)

  if (isLoading) return <div className="grid place-items-center py-20"><Spinner /></div>
  if (isError || !project) {
    return <p className="py-16 text-center text-sm text-muted">Project not found.</p>
  }

  const submitTask = async (data) => {
    if (taskModal?.task) await b.updateTask({ id: taskModal.task.id, data })
    else await b.createTask({ ...data, project: id })
    setTaskModal(null)
  }

  return (
    <div className="space-y-5">
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-ink">
        <ArrowLeft size={13} /> Projects
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: project.color }} />
            <h1 className="text-xl font-semibold text-ink">{project.name}</h1>
            <span className="text-[12px] lowercase" style={{ color: PROJECT_STATUS_META[project.status]?.color }}>
              {PROJECT_STATUS_META[project.status]?.label}
            </span>
          </div>
          {project.description && (
            <p className="mt-1 max-w-2xl text-sm text-muted">{project.description}</p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[12px] text-muted">
            <span>{counts?.done ?? 0}/{counts?.tasks ?? 0} tasks</span>
            <span>·</span>
            <span>{project.progress || 0}% complete</span>
            {project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-accent hover:underline">
                repo <ExternalLink size={11} />
              </a>
            )}
            {project.deployUrl && (
              <a href={project.deployUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-accent hover:underline">
                live <ExternalLink size={11} />
              </a>
            )}
          </div>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setEditProject(true)}>
          <Settings2 size={13} /> Edit
        </Button>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${project.progress || 0}%` }} />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-hairline">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              '-mb-px shrink-0 border-b-2 px-3 py-2 text-[13px] font-medium transition-colors',
              tab === t ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Board' &&
        (b.isLoading ? (
          <div className="grid place-items-center py-12"><Spinner /></div>
        ) : (
          <Board
            board={b.board}
            onMove={b.moveTask}
            onAddTask={(status) => setTaskModal({ status })}
            onTaskClick={(task) => setTaskModal({ task })}
          />
        ))}

      {tab === 'List' && <TaskList board={b.board} onTaskClick={(task) => setTaskModal({ task })} onAdd={() => setTaskModal({ status: 'TODO' })} />}

      {tab === 'Milestones' && <MilestonesTab projectId={id} />}

      {tab === 'Activity' && <ProjectActivityTab projectId={id} />}

      {tab === 'Analytics' && <AnalyticsTab projectId={id} />}

      {tab === 'Settings' && (
        <Card className="p-4 sm:p-5">
          <DynamicForm
            fields={projectFields}
            initial={project}
            onSubmit={async (data) => {
              await update(data)
              setEditProject(false)
            }}
            busy={saving}
            submitLabel="Save changes"
          />
        </Card>
      )}

      {/* Task modal */}
      <Modal
        open={!!taskModal}
        onClose={() => setTaskModal(null)}
        title={taskModal?.task ? 'Edit task' : 'New task'}
        size="lg"
      >
        {taskModal && (
          <DynamicForm
            fields={taskFields}
            initial={taskModal.task || { status: taskModal.status || 'TODO' }}
            onSubmit={submitTask}
            onCancel={() => setTaskModal(null)}
            busy={b.busy}
            submitLabel={taskModal.task ? 'Save' : 'Create task'}
          />
        )}
        {taskModal?.task && (
          <div className="mt-3 border-t border-hairline pt-3">
            <button
              onClick={async () => {
                if (confirm('Delete this task?')) {
                  await b.removeTask(taskModal.task.id)
                  setTaskModal(null)
                }
              }}
              className="text-[12px] text-danger hover:underline"
            >
              Delete task
            </button>
          </div>
        )}
      </Modal>

      {/* Edit project modal (mirrors Settings tab) */}
      <Modal open={editProject} onClose={() => setEditProject(false)} title="Edit project" size="lg">
        <DynamicForm
          fields={projectFields}
          initial={project}
          onSubmit={async (data) => {
            await update(data)
            setEditProject(false)
          }}
          onCancel={() => setEditProject(false)}
          busy={saving}
          submitLabel="Save changes"
        />
      </Modal>
    </div>
  )
}

function TaskList({ board, onTaskClick, onAdd }) {
  const cols = board?.columns ?? []
  const has = cols.some((c) => c.tasks.length)
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" variant="secondary" onClick={onAdd}>New task</Button>
      </div>
      {!has && <Card className="p-8 text-center text-[13px] text-muted-soft">No tasks yet.</Card>}
      {TASK_STATUS.map((s) => {
        const col = cols.find((c) => c.status === s)
        if (!col?.tasks.length) return null
        return (
          <div key={s}>
            <div className="mb-1.5 flex items-center gap-2 text-[12px] font-semibold text-ink">
              <span className="h-2 w-2 rounded-full" style={{ background: STATUS_META[s].color }} />
              {STATUS_META[s].label} <span className="text-muted-soft">{col.tasks.length}</span>
            </div>
            <Card className="divide-y divide-hairline">
              {col.tasks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onTaskClick(t)}
                  className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-surface-hover"
                >
                  <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{t.title}</span>
                  {t.dueDate && (
                    <span className="shrink-0 text-[11px] text-muted-soft">
                      {new Date(t.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                  )}
                </button>
              ))}
            </Card>
          </div>
        )
      })}
    </div>
  )
}

function MilestonesTab({ projectId }) {
  const collection = useMilestones(projectId)
  return (
    <CollectionSection
      title="Milestones"
      noun="milestone"
      collection={collection}
      fields={milestoneFields}
      renderItem={(m) => (
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={!!m.completedAt}
            onChange={(e) => collection.update({ id: m.id, data: { completed: e.target.checked } })}
            className="mt-0.5"
          />
          <span>
            <span className={cn('text-[13px]', m.completedAt ? 'text-muted-soft line-through' : 'text-ink')}>
              {m.title}
            </span>
            {m.dueDate && (
              <span className="ml-2 text-[12px] text-muted-soft">
                {new Date(m.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            )}
          </span>
        </label>
      )}
    />
  )
}

function ProjectActivityTab({ projectId }) {
  const { data, isLoading } = useProjectActivity(projectId)
  if (isLoading) return <div className="grid place-items-center py-10"><Spinner /></div>
  return (
    <Card className="p-4">
      <ActivityFeed items={data?.activity ?? []} compact />
    </Card>
  )
}

function AnalyticsTab({ projectId }) {
  const { data, isLoading } = useProjectAnalytics(projectId)
  if (isLoading) return <div className="grid place-items-center py-10"><Spinner /></div>
  if (!data) return null
  const maxDay = Math.max(1, ...data.completionsByDay.map((d) => d.completed))
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Tasks" value={data.taskTotal} />
        <Stat label="Done" value={data.byStatus.DONE} />
        <Stat label="Avg cycle" value={data.avgCycleDays != null ? `${data.avgCycleDays}d` : '—'} />
        <Stat label="Est / actual" value={`${Math.round(data.time.estimatedMinutes / 60)}h / ${Math.round(data.time.actualMinutes / 60)}h`} />
      </div>

      <Card className="p-4">
        <div className="mb-3 text-[12px] font-semibold text-ink">Completions — last 14 days</div>
        <div className="flex h-24 items-end gap-1">
          {data.completionsByDay.map((d) => (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-sm bg-accent"
                style={{ height: `${(d.completed / maxDay) * 100}%`, minHeight: d.completed ? 4 : 0 }}
                title={`${d.date}: ${d.completed}`}
              />
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <div className="mb-2 text-[12px] font-semibold text-ink">By status</div>
        <div className="space-y-1.5">
          {TASK_STATUS.map((s) => {
            const n = data.byStatus[s] || 0
            const pct = data.taskTotal ? (n / data.taskTotal) * 100 : 0
            return (
              <div key={s} className="flex items-center gap-2 text-[12px]">
                <span className="w-24 text-muted">{STATUS_META[s].label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-strong">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: STATUS_META[s].color }} />
                </div>
                <span className="w-6 text-right text-muted-soft">{n}</span>
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <Card className="p-3">
      <div className="text-lg font-semibold text-ink">{value}</div>
      <div className="text-[11px] text-muted">{label}</div>
    </Card>
  )
}
