import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, NotebookPen, Star, Archive, Folder, Sparkles, Network } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Spinner } from '../components/ui/Spinner'
import { cn } from '../lib/cn'
import { useNotes, useNoteFolders, useNoteGraph, useAskKnowledge } from '../features/notes/hooks'
import { NoteGraph } from '../features/notes/NoteGraph'
import { PageHero } from '../components/motion/PageHero'
import { EmptyCard } from '../components/ui/EmptyCard'

const VIEWS = [
  { id: 'notes', label: 'Notes', icon: NotebookPen },
  { id: 'graph', label: 'Graph', icon: Network },
  { id: 'ask', label: 'Ask', icon: Sparkles },
]

export function Notes() {
  const nav = useNavigate()
  const [view, setView] = useState('notes')
  const [scope, setScope] = useState('all') // all | favorites | archived
  const [folder, setFolder] = useState(null)
  const [q, setQ] = useState('')

  const filters = useMemo(() => {
    const f = {}
    if (scope === 'favorites') f.favorite = 'true'
    f.archived = scope === 'archived' ? 'true' : 'false'
    if (folder != null) f.folder = folder
    if (q.trim()) f.q = q.trim()
    return f
  }, [scope, folder, q])

  const notes = useNotes(filters)
  const { data: folderData } = useNoteFolders()
  const folders = (folderData?.folders ?? []).filter((f) => f.count - f.archived > 0 || f.folder === '')

  const newNote = async () => {
    const note = await notes.create({ title: 'Untitled note', folder: folder || '' })
    nav(`/notes/${note.note.id}`)
  }

  return (
    <div className="space-y-5">
      <PageHero
        page="notes"
        eyebrow="Knowledge"
        title="Your second"
        accent="brain"
        subtitle={<>Your markdown knowledge base.</>}
        actions={
          <>
            <Button size="sm" onClick={newNote} loading={notes.busy}>
            <Plus size={14} /> New note
            </Button>
          </>
        }
      />

      <div className="flex gap-1 border-b border-hairline">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            onClick={() => setView(v.id)}
            className={cn(
              '-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-[13px] font-medium transition-colors',
              view === v.id ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            <v.icon size={13} /> {v.label}
          </button>
        ))}
      </div>

      {view === 'ask' && <AskPanel onOpen={(id) => nav(`/notes/${id}`)} />}

      {view === 'graph' && <GraphPanel onOpen={(id) => nav(`/notes/${id}`)} />}

      {view === 'notes' && (
        <div className="flex flex-col gap-5 lg:flex-row">
          <aside className="shrink-0 space-y-1 lg:w-48">
            <RailButton active={scope === 'all' && folder == null} onClick={() => { setScope('all'); setFolder(null) }} icon={NotebookPen}>
              All notes
            </RailButton>
            <RailButton active={scope === 'favorites'} onClick={() => { setScope('favorites'); setFolder(null) }} icon={Star}>
              Favorites
            </RailButton>
            <RailButton active={scope === 'archived'} onClick={() => { setScope('archived'); setFolder(null) }} icon={Archive}>
              Archived
            </RailButton>
            {folders.length > 0 && (
              <div className="pt-2">
                <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-soft">
                  Folders
                </div>
                {folders.map((f) => (
                  <RailButton
                    key={f.folder}
                    active={scope !== 'archived' && folder === f.folder}
                    onClick={() => { setScope('all'); setFolder(f.folder) }}
                    icon={Folder}
                  >
                    <span className="flex-1 truncate">{f.folder || 'Unfiled'}</span>
                    <span className="text-muted-soft">{f.count - f.archived}</span>
                  </RailButton>
                ))}
              </div>
            )}
          </aside>

          <div className="min-w-0 flex-1 space-y-3">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search notes…"
              className="h-9 w-full rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-sm text-ink placeholder:text-muted-soft outline-none focus-visible:border-accent"
            />
            {notes.isLoading ? (
              <div className="grid place-items-center py-16"><Spinner /></div>
            ) : notes.items.length === 0 ? (
              <EmptyCard seed="notes-0">
                <NotebookPen size={22} className="text-muted-soft" />
                <p className="text-[13px] text-muted">
                  {q ? 'No notes match your search.' : 'No notes here yet.'}
                </p>
              </EmptyCard>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {notes.items.map((n) => (
                  <button key={n.id} onClick={() => nav(`/notes/${n.id}`)} className="text-left">
                    <Card className="h-full p-4 transition-colors hover:border-hairline-strong">
                      <div className="flex items-center gap-2">
                        {n.favorite && <Star size={12} className="shrink-0 text-warning" fill="currentColor" />}
                        <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink">{n.title}</span>
                      </div>
                      {n.excerpt && <p className="mt-1.5 line-clamp-3 text-[12px] text-muted">{n.excerpt}</p>}
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-soft">
                        {n.folder && <span className="flex items-center gap-1"><Folder size={10} />{n.folder}</span>}
                        {n.tags?.slice(0, 3).map((t) => (
                          <span key={t} className="rounded bg-surface-strong px-1.5 py-0.5">{t}</span>
                        ))}
                        {n.links?.length > 0 && <span>· {n.links.length} link{n.links.length === 1 ? '' : 's'}</span>}
                      </div>
                    </Card>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function RailButton({ active, onClick, icon: Icon, children }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors',
        active ? 'bg-accent-subtle text-ink' : 'text-muted hover:bg-surface-hover hover:text-ink',
      )}
    >
      <Icon size={13} className="shrink-0" />
      {children}
    </button>
  )
}

function GraphPanel({ onOpen }) {
  const { data, isLoading } = useNoteGraph()
  if (isLoading) return <div className="grid place-items-center py-16"><Spinner /></div>
  return (
    <Card className="p-4">
      <NoteGraph nodes={data?.nodes ?? []} edges={data?.edges ?? []} onOpen={onOpen} />
    </Card>
  )
}

function AskPanel({ onOpen }) {
  const [q, setQ] = useState('')
  const ask = useAskKnowledge()
  const submit = (e) => {
    e.preventDefault()
    if (q.trim().length >= 3) ask.mutate(q.trim())
  }
  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask your knowledge base a question…"
          className="h-10 flex-1 rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-sm text-ink placeholder:text-muted-soft outline-none focus-visible:border-accent"
        />
        <Button type="submit" size="sm" loading={ask.isPending}>Ask</Button>
      </form>

      {ask.data && (
        <Card className="space-y-3 p-4">
          <p className="text-[13px] text-ink-soft">{ask.data.answer}</p>
          {ask.data.sources?.length > 0 && (
            <div className="space-y-1.5 border-t border-hairline pt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-soft">Sources</div>
              {ask.data.sources.map((s) => (
                <button
                  key={s.id}
                  onClick={() => onOpen(s.id)}
                  className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-surface-hover"
                >
                  <span className="text-[13px] text-ink">{s.title}</span>
                  {s.excerpt && <span className="mt-0.5 block truncate text-[11px] text-muted-soft">{s.excerpt}</span>}
                </button>
              ))}
            </div>
          )}
        </Card>
      )}
      <p className="text-[11px] text-muted-soft">
        Keyword search today; AI-generated answers connect with the agent system in phase 20.
      </p>
    </div>
  )
}
