import { useMemo, useState } from 'react'
import {
  Plus,
  Bookmark as BookmarkIcon,
  Star,
  Archive,
  Folder,
  ExternalLink,
  Sparkles,
  Pencil,
  Trash2,
  Globe,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { DynamicForm } from '../features/portfolio/DynamicForm'
import { cn } from '../lib/cn'
import { useBookmarks, useBookmarkFolders } from '../features/bookmarks/hooks'
import { PageHero } from '../components/motion/PageHero'
import { EmptyCard } from '../components/ui/EmptyCard'

const addFields = [
  { name: 'url', label: 'URL', type: 'text', required: true, span: 2 },
  { name: 'folder', label: 'Folder', type: 'text' },
  { name: 'tags', label: 'Tags', type: 'tags', hint: 'comma-separated' },
]
const editFields = [
  { name: 'title', label: 'Title', type: 'text', required: true, span: 2 },
  { name: 'url', label: 'URL', type: 'text', span: 2 },
  { name: 'folder', label: 'Folder', type: 'text' },
  { name: 'tags', label: 'Tags', type: 'tags', hint: 'comma-separated' },
  { name: 'description', label: 'Description', type: 'textarea' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
]

export function Bookmarks() {
  const [scope, setScope] = useState('all')
  const [folder, setFolder] = useState(null)
  const [q, setQ] = useState('')
  const [modal, setModal] = useState(null) // { new } | { edit } | null

  const filters = useMemo(() => {
    const f = { archived: scope === 'archived' ? 'true' : 'false' }
    if (scope === 'favorites') f.favorite = 'true'
    if (folder != null) f.folder = folder
    if (q.trim()) f.q = q.trim()
    return f
  }, [scope, folder, q])

  const bm = useBookmarks(filters)
  const { data: folderData } = useBookmarkFolders()
  const folders = (folderData?.folders ?? []).filter((f) => f.count - f.archived > 0)

  const submitAdd = async (data) => {
    await bm.create(data)
    setModal(null)
  }
  const submitEdit = async (data) => {
    await bm.update({ id: modal.edit.id, data })
    setModal(null)
  }

  return (
    <div className="space-y-5">
      <PageHero
        page="bookmarks"
        eyebrow="Knowledge"
        title="Links worth"
        accent="keeping"
        subtitle={<>Save links; titles and summaries fill in automatically.</>}
        actions={
          <>
            <Button size="sm" onClick={() => setModal({ new: true })} loading={bm.creating}>
            <Plus size={14} /> Add bookmark
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-5 lg:flex-row">
        <aside className="shrink-0 space-y-1 lg:w-48">
          <Rail active={scope === 'all' && folder == null} onClick={() => { setScope('all'); setFolder(null) }} icon={BookmarkIcon}>
            All
          </Rail>
          <Rail active={scope === 'favorites'} onClick={() => { setScope('favorites'); setFolder(null) }} icon={Star}>
            Favorites
          </Rail>
          <Rail active={scope === 'archived'} onClick={() => { setScope('archived'); setFolder(null) }} icon={Archive}>
            Archived
          </Rail>
          {folders.length > 0 && (
            <div className="pt-2">
              <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-soft">Folders</div>
              {folders.map((f) => (
                <Rail
                  key={f.folder}
                  active={scope !== 'archived' && folder === f.folder}
                  onClick={() => { setScope('all'); setFolder(f.folder) }}
                  icon={Folder}
                >
                  <span className="flex-1 truncate">{f.folder || 'Unfiled'}</span>
                  <span className="text-muted-soft">{f.count - f.archived}</span>
                </Rail>
              ))}
            </div>
          )}
        </aside>

        <div className="min-w-0 flex-1 space-y-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search bookmarks…"
            className="h-9 w-full rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-sm text-ink placeholder:text-muted-soft outline-none focus-visible:border-accent"
          />

          {bm.isLoading ? (
            <div className="grid place-items-center py-16"><Spinner /></div>
          ) : bm.items.length === 0 ? (
            <EmptyCard seed="bookmarks-0">
              <BookmarkIcon size={22} className="text-muted-soft" />
              <p className="text-[13px] text-muted">{q ? 'No bookmarks match.' : 'No bookmarks here yet.'}</p>
            </EmptyCard>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {bm.items.map((b) => (
                <Card key={b.id} className="flex flex-col p-3.5">
                  <div className="flex items-start gap-2.5">
                    <Favicon src={b.favicon} />
                    <div className="min-w-0 flex-1">
                      <a
                        href={b.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-[13px] font-medium text-ink hover:text-accent"
                      >
                        <span className="truncate">{b.title || b.url}</span>
                        <ExternalLink size={11} className="shrink-0 text-muted-soft" />
                      </a>
                      <div className="truncate text-[11px] text-muted-soft">{b.siteName || hostOf(b.url)}</div>
                    </div>
                    <button
                      onClick={() => bm.update({ id: b.id, data: { favorite: !b.favorite } })}
                      className={cn('shrink-0 rounded p-1', b.favorite ? 'text-warning' : 'text-muted-soft hover:text-ink')}
                      aria-label="Favorite"
                    >
                      <Star size={13} fill={b.favorite ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  {(b.aiSummary?.text || b.description) && (
                    <p className="mt-2 line-clamp-3 text-[12px] text-muted">
                      {b.aiSummary?.text || b.description}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-soft">
                    {b.folder && <span className="flex items-center gap-1"><Folder size={10} />{b.folder}</span>}
                    {b.tags?.slice(0, 3).map((t) => (
                      <span key={t} className="rounded bg-surface-strong px-1.5 py-0.5">{t}</span>
                    ))}
                  </div>

                  <div className="mt-2.5 flex items-center gap-0.5 border-t border-hairline pt-2">
                    <IconBtn
                      title="Summarise the page"
                      onClick={() => bm.summarize(b.id)}
                      loading={bm.summarizingId === b.id}
                    >
                      <Sparkles size={13} />
                    </IconBtn>
                    <IconBtn title="Edit" onClick={() => setModal({ edit: b })}>
                      <Pencil size={13} />
                    </IconBtn>
                    <IconBtn
                      title={b.archived ? 'Unarchive' : 'Archive'}
                      onClick={() => bm.update({ id: b.id, data: { archived: !b.archived } })}
                    >
                      <Archive size={13} className={b.archived ? 'text-accent' : ''} />
                    </IconBtn>
                    <IconBtn
                      title="Delete"
                      danger
                      onClick={() => confirm('Delete this bookmark?') && bm.remove(b.id)}
                    >
                      <Trash2 size={13} />
                    </IconBtn>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.edit ? 'Edit bookmark' : 'Add bookmark'} size="lg">
        {modal?.new && (
          <>
            <p className="mb-3 text-[12px] text-muted-soft">
              Paste a URL — the title, site name and icon are fetched automatically.
            </p>
            <DynamicForm fields={addFields} onSubmit={submitAdd} onCancel={() => setModal(null)} busy={bm.creating} submitLabel="Add bookmark" />
          </>
        )}
        {modal?.edit && (
          <DynamicForm
            fields={editFields}
            initial={{ ...modal.edit, tags: modal.edit.tags || [] }}
            onSubmit={submitEdit}
            onCancel={() => setModal(null)}
            busy={bm.busy}
          />
        )}
      </Modal>
    </div>
  )
}

function hostOf(url) {
  try {
    return new URL(url).hostname
  } catch {
    return url
  }
}

function Favicon({ src }) {
  const [ok, setOk] = useState(true)
  if (!src || !ok) {
    return (
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-surface-strong text-muted-soft">
        <Globe size={14} />
      </span>
    )
  }
  return (
    <img
      src={src}
      alt=""
      onError={() => setOk(false)}
      className="h-8 w-8 shrink-0 rounded-md border border-hairline bg-white object-contain p-1"
    />
  )
}

function Rail({ active, onClick, icon: Icon, children }) {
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

function IconBtn({ title, onClick, danger, loading, children }) {
  return (
    <button
      onClick={onClick}
      title={title}
      disabled={loading}
      className={cn(
        'rounded p-1.5 text-muted-soft disabled:opacity-40',
        danger ? 'hover:bg-surface-hover hover:text-danger' : 'hover:bg-surface-hover hover:text-ink',
      )}
    >
      {loading ? <span className="block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : children}
    </button>
  )
}
