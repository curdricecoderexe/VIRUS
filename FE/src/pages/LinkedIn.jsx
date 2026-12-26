import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { DynamicForm } from '../features/portfolio/DynamicForm'
import { cn } from '../lib/cn'
import { useLinkedinProfile, useLinkedinItems } from '../features/integrations/hooks'
import { PageHero } from '../components/motion/PageHero'

const DRAFT_STATUS = ['draft', 'scheduled', 'published', 'archived']

export function LinkedIn() {
  const { profile, isLoading, save, saving } = useLinkedinProfile()
  const [editStats, setEditStats] = useState(false)

  if (isLoading || !profile) return <div className="grid place-items-center py-20"><Spinner /></div>

  const last = profile.snapshots?.[profile.snapshots.length - 2]
  const delta = (cur, prev) => (prev != null && prev !== cur ? cur - prev : null)

  return (
    <div className="space-y-5">
      <Link to="/integrations" className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-ink">
        <ArrowLeft size={13} /> Integrations
      </Link>
      <PageHero
        page="linkedin"
        eyebrow="Presence"
        title="Grow your"
        accent="network"
        subtitle={profile.headline || 'Track your presence and plan content — no scraping.'}
        actions={
          <Button size="sm" variant="secondary" onClick={() => setEditStats(true)}>
            Update stats
          </Button>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        <Metric label="Followers" value={profile.followers} delta={delta(profile.followers, last?.followers)} />
        <Metric label="Connections" value={profile.connections} delta={delta(profile.connections, last?.connections)} />
        <Metric label="SSI" value={profile.ssi} delta={delta(profile.ssi, last?.ssi)} />
      </div>

      {profile.snapshots?.length > 1 && (
        <Card className="p-4">
          <div className="mb-2 text-[12px] font-semibold text-ink">Follower history</div>
          <Sparkline points={profile.snapshots.map((s) => s.followers || 0)} />
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ItemColumn kind="idea" title="Content ideas" noun="idea" />
        <ItemColumn kind="draft" title="Post drafts" noun="draft" statuses={DRAFT_STATUS} />
      </div>

      <Modal open={editStats} onClose={() => setEditStats(false)} title="Update LinkedIn stats" size="md">
        <DynamicForm
          fields={[
            { name: 'headline', label: 'Headline', type: 'text', span: 2 },
            { name: 'url', label: 'Profile URL', type: 'text', span: 2 },
            { name: 'followers', label: 'Followers', type: 'number' },
            { name: 'connections', label: 'Connections', type: 'number' },
            { name: 'ssi', label: 'SSI (0–100)', type: 'number' },
            { name: 'goals', label: 'Goals', type: 'textarea', span: 2 },
          ]}
          initial={profile}
          onSubmit={async (data) => {
            await save(data)
            setEditStats(false)
          }}
          onCancel={() => setEditStats(false)}
          busy={saving}
        />
      </Modal>
    </div>
  )
}

function Metric({ label, value, delta }) {
  return (
    <Card className="p-3.5">
      <div className="flex items-baseline gap-1.5">
        <span className="text-lg font-semibold tabular-nums text-ink">{(value ?? 0).toLocaleString()}</span>
        {delta != null && delta !== 0 && (
          <span className={cn('text-[11px]', delta > 0 ? 'text-success' : 'text-danger')}>
            {delta > 0 ? '+' : ''}{delta}
          </span>
        )}
      </div>
      <div className="mt-0.5 text-[12px] text-muted">{label}</div>
    </Card>
  )
}

function Sparkline({ points }) {
  if (points.length < 2) return null
  const max = Math.max(...points)
  const min = Math.min(...points)
  const span = max - min || 1
  const w = 100
  const d = points
    .map((p, i) => `${(i / (points.length - 1)) * w},${28 - ((p - min) / span) * 26}`)
    .join(' ')
  return (
    <svg viewBox={`0 0 ${w} 28`} preserveAspectRatio="none" className="h-14 w-full">
      <polyline points={d} fill="none" stroke="var(--accent)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function ItemColumn({ kind, title, noun, statuses }) {
  const col = useLinkedinItems(kind)
  const [modal, setModal] = useState(null)

  const fields = [
    { name: 'title', label: 'Title', type: 'text', required: true, span: 2 },
    ...(kind === 'draft' ? [{ name: 'hook', label: 'Hook', type: 'text', span: 2 }] : []),
    { name: 'body', label: kind === 'draft' ? 'Post body' : 'Notes', type: 'textarea', rows: kind === 'draft' ? 6 : 3, span: 2 },
    { name: 'tags', label: 'Tags', type: 'tags', hint: 'comma-separated', span: 2 },
    ...(statuses ? [{ name: 'status', label: 'Status', type: 'select', default: 'draft', options: statuses.map((s) => ({ value: s, label: s })) }] : []),
  ]

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-[14px] font-semibold text-ink">{title}</h2>
        <Button size="sm" variant="secondary" onClick={() => setModal({ new: true })}>
          <Plus size={13} /> Add
        </Button>
      </div>
      {col.isLoading ? (
        <div className="grid place-items-center py-8"><Spinner /></div>
      ) : col.items.length === 0 ? (
        <Card className="p-6 text-center text-[12px] text-muted-soft">No {noun}s yet.</Card>
      ) : (
        <div className="space-y-2">
          {col.items.map((it) => (
            <Card key={it.id} className="p-3">
              <div className="flex items-start gap-2">
                <button onClick={() => setModal({ edit: it })} className="min-w-0 flex-1 text-left">
                  <div className="truncate text-[13px] font-medium text-ink">{it.title || '(untitled)'}</div>
                  {(it.hook || it.body) && (
                    <p className="mt-0.5 line-clamp-2 text-[12px] text-muted">{it.hook || it.body}</p>
                  )}
                  <div className="mt-1 flex flex-wrap gap-1 text-[10px] text-muted-soft">
                    {statuses && <span className="rounded bg-surface-strong px-1.5 py-0.5">{it.status}</span>}
                    {it.tags?.slice(0, 3).map((t) => (
                      <span key={t} className="rounded bg-surface-strong px-1.5 py-0.5">{t}</span>
                    ))}
                  </div>
                </button>
                <button onClick={() => col.remove(it.id)} className="shrink-0 rounded p-1 text-muted-soft hover:text-danger">
                  <Trash2 size={12} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.edit ? `Edit ${noun}` : `New ${noun}`} size="lg">
        {modal && (
          <DynamicForm
            fields={fields}
            initial={modal.edit ? { ...modal.edit, tags: modal.edit.tags || [] } : {}}
            onSubmit={async (data) => {
              if (modal.edit) await col.update({ id: modal.edit.id, data })
              else await col.create(data)
              setModal(null)
            }}
            onCancel={() => setModal(null)}
            busy={col.busy}
          />
        )}
      </Modal>
    </section>
  )
}
