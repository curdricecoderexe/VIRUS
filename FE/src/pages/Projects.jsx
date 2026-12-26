import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, FolderKanban } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { DynamicForm } from '../features/portfolio/DynamicForm'
import { useProjects } from '../features/projects/hooks'
import { projectFields, PROJECT_STATUS_META } from '../features/projects/config'
import { cn } from '../lib/cn'
import { PageHero } from '../components/motion/PageHero'
import { EmptyCard } from '../components/ui/EmptyCard'
import { pickPhoto, SCENIC, WORKSPACE } from '../lib/images'

const FILTERS = ['All', 'ACTIVE', 'PLANNED', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']

export function Projects() {
  const [filter, setFilter] = useState('All')
  const [creating, setCreating] = useState(false)
  const { items, isLoading, create, busy } = useProjects()

  const shown = filter === 'All' ? items : items.filter((p) => p.status === filter)

  return (
    <div className="space-y-5">
      <PageHero
        page="projects"
        eyebrow="Work"
        title="Projects"
        accent="in motion"
        subtitle={<>{items.length} project{items.length === 1 ? '' : 's'} · track tasks, milestones and progress.</>}
        actions={
          <>
            <Button size="sm" onClick={() => setCreating(true)}>
            <Plus size={14} /> New project
            </Button>
          </>
        }
      />

      <div className="flex gap-1 overflow-x-auto">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'shrink-0 rounded-md px-2.5 py-1 text-[12px] font-medium',
              filter === f ? 'bg-accent-subtle text-ink' : 'text-muted hover:text-ink',
            )}
          >
            {f === 'All' ? 'All' : PROJECT_STATUS_META[f]?.label ?? f}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : shown.length === 0 ? (
        <EmptyCard seed="projects-0">
          <FolderKanban size={22} className="text-muted-soft" />
          <p className="text-[13px] text-muted">No projects here.</p>
        </EmptyCard>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => (
            <Link key={p.id} to={`/projects/${p.id}`}>
              <Card className="group h-full overflow-hidden transition-colors hover:border-hairline-strong">
                <div className="relative -mb-1 h-28 overflow-hidden">
                  <img
                    src={p.images?.[0] || pickPhoto(p.id, [...WORKSPACE, ...SCENIC], 640, 280)}
                    alt=""
                    aria-hidden
                    loading="lazy"
                    onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[color:var(--bg)] via-black/10 to-transparent" />
                  <span className="absolute left-3 top-3 h-2.5 w-2.5 rounded-full ring-2 ring-white/70" style={{ background: p.color || 'var(--accent)' }} />
                </div>
                <div className="p-4 pt-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ background: p.color || 'var(--accent)' }}
                  />
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink">
                    {p.name}
                  </span>
                  <span
                    className="shrink-0 text-[11px] lowercase"
                    style={{ color: PROJECT_STATUS_META[p.status]?.color }}
                  >
                    {PROJECT_STATUS_META[p.status]?.label ?? p.status}
                  </span>
                </div>
                {p.description && (
                  <p className="mt-1.5 line-clamp-2 text-[12px] text-muted">{p.description}</p>
                )}
                <div className="mt-3">
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: `${p.progress || 0}%` }}
                    />
                  </div>
                  <div className="mt-1 text-[11px] text-muted-soft">{p.progress || 0}% complete</div>
                </div>
                {p.technologies?.length > 0 && (
                  <div className="mt-2 truncate text-[11px] text-muted-soft">
                    {p.technologies.join(' · ')}
                  </div>
                )}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="New project" size="lg">
        <DynamicForm
          fields={projectFields}
          onSubmit={async (data) => {
            await create(data)
            setCreating(false)
          }}
          onCancel={() => setCreating(false)}
          busy={busy}
          submitLabel="Create project"
        />
      </Modal>
    </div>
  )
}
