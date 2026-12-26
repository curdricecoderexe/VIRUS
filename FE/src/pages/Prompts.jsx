import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Sparkles, Star } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { DynamicForm } from '../features/portfolio/DynamicForm'
import { cn } from '../lib/cn'
import { usePrompts } from '../features/prompts/hooks'
import { PageHero } from '../components/motion/PageHero'
import { EmptyCard } from '../components/ui/EmptyCard'

const newFields = [
  { name: 'title', label: 'Title', type: 'text', required: true, span: 2 },
  { name: 'model', label: 'Model', type: 'text', hint: 'e.g. claude-sonnet-5' },
  { name: 'tags', label: 'Tags', type: 'tags', hint: 'comma-separated' },
  { name: 'body', label: 'Prompt', type: 'textarea', rows: 6, span: 2, hint: 'Use {{variables}} for the reusable parts' },
]

export function Prompts() {
  const nav = useNavigate()
  const [scope, setScope] = useState('all')
  const [q, setQ] = useState('')
  const [creating, setCreating] = useState(false)

  const filters = { archived: scope === 'archived' ? 'true' : 'false' }
  if (scope === 'favorites') filters.favorite = 'true'
  if (q.trim()) filters.q = q.trim()

  const prompts = usePrompts(filters)

  return (
    <div className="space-y-5">
      <PageHero
        page="prompts"
        eyebrow="Knowledge"
        title="Prompts that"
        accent="spark"
        subtitle={<>A versioned library of reusable prompts.</>}
        actions={
          <>
            <Button size="sm" onClick={() => setCreating(true)}>
            <Plus size={14} /> New prompt
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {['all', 'favorites', 'archived'].map((s) => (
          <button
            key={s}
            onClick={() => setScope(s)}
            className={cn(
              'rounded-md px-2.5 py-1 text-[12px] font-medium capitalize',
              scope === s ? 'bg-accent-subtle text-ink' : 'text-muted hover:text-ink',
            )}
          >
            {s}
          </button>
        ))}
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search prompts…"
          className="ml-auto h-8 w-48 rounded-xl border border-hairline-strong bg-surface-strong/60 px-2.5 text-[13px] text-ink placeholder:text-muted-soft outline-none focus-visible:border-accent"
        />
      </div>

      {prompts.isLoading ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : prompts.items.length === 0 ? (
        <EmptyCard seed="prompts-0">
          <Sparkles size={22} className="text-muted-soft" />
          <p className="text-[13px] text-muted">{q ? 'No prompts match.' : 'No prompts yet.'}</p>
        </EmptyCard>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {prompts.items.map((p) => (
            <button key={p.id} onClick={() => nav(`/prompts/${p.id}`)} className="text-left">
              <Card className="h-full p-4 transition-colors hover:border-hairline-strong">
                <div className="flex items-center gap-2">
                  {p.favorite && <Star size={12} className="shrink-0 text-warning" fill="currentColor" />}
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink">{p.title}</span>
                  <span className="shrink-0 text-[11px] text-muted-soft">v{p.currentVersion}</span>
                </div>
                <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap font-mono text-[11px] text-muted">{p.body || '—'}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-soft">
                  {p.model && <span className="rounded bg-surface-strong px-1.5 py-0.5">{p.model}</span>}
                  {p.variables?.length > 0 && <span>{p.variables.length} var{p.variables.length === 1 ? '' : 's'}</span>}
                  {p.rating > 0 && <span className="text-warning">{'★'.repeat(p.rating)}</span>}
                  {p.tags?.slice(0, 2).map((t) => (
                    <span key={t} className="rounded bg-surface-strong px-1.5 py-0.5">{t}</span>
                  ))}
                </div>
              </Card>
            </button>
          ))}
        </div>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="New prompt" size="lg">
        <DynamicForm
          fields={newFields}
          onSubmit={async (data) => {
            const p = await prompts.create(data)
            setCreating(false)
            nav(`/prompts/${p.prompt.id}`)
          }}
          onCancel={() => setCreating(false)}
          busy={prompts.busy}
          submitLabel="Create"
        />
      </Modal>
    </div>
  )
}
