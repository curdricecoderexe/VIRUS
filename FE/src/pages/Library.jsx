import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  BookMarked,
  BookOpen,
  Clapperboard,
  Gamepad2,
  Headphones,
  LibraryBig,
  Minus,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Swords,
  Trash2,
  Tv,
  UsersRound,
  BookOpenText,
  Check,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { PageHero } from '../components/motion/PageHero'
import { CountUp } from '../components/motion/CountUp'
import { DynamicForm } from '../features/portfolio/DynamicForm'
import { useCollection, useCommunity } from '../features/community/hooks'
import { Avatar, Chips, LikeButton, Segmented, Stars, VisibilityIcon } from '../features/community/bits'
import { VISIBILITY, hueOf } from '../features/community/util'
import { cn } from '../lib/cn'

const LIB_KINDS = [
  { value: 'book', label: 'Books', one: 'Book', icon: BookOpen, unit: 'pages', verb: 'Reading' },
  { value: 'novel', label: 'Novels', one: 'Novel', icon: BookOpenText, unit: 'chapters', verb: 'Reading' },
  { value: 'movie', label: 'Movies', one: 'Movie', icon: Clapperboard, unit: '', verb: 'Watching' },
  { value: 'series', label: 'Series', one: 'Series', icon: Tv, unit: 'episodes', verb: 'Watching' },
  { value: 'anime', label: 'Anime', one: 'Anime', icon: Swords, unit: 'episodes', verb: 'Watching' },
  { value: 'manga', label: 'Manga', one: 'Manga', icon: BookMarked, unit: 'chapters', verb: 'Reading' },
  { value: 'game', label: 'Games', one: 'Game', icon: Gamepad2, unit: 'hours', verb: 'Playing' },
  { value: 'podcast', label: 'Podcasts', one: 'Podcast', icon: Headphones, unit: 'episodes', verb: 'Listening' },
]
const kindOf = (k) => LIB_KINDS.find((x) => x.value === k) || LIB_KINDS[0]
const STATUS = [
  { value: 'in_progress', label: 'In progress' },
  { value: 'planned', label: 'Up next' },
  { value: 'done', label: 'Finished' },
  { value: 'dropped', label: 'Dropped' },
]
const statusLabel = (s, kind) => (s === 'in_progress' ? kindOf(kind).verb : STATUS.find((x) => x.value === s)?.label)

const fields = (kind) => [
  { name: 'kind', label: 'Type', type: 'select', options: LIB_KINDS.map((k) => ({ value: k.value, label: k.one })) },
  { name: 'status', label: 'Status', type: 'select', options: STATUS },
  { name: 'title', label: 'Title', type: 'text', required: true, span: 2 },
  { name: 'creator', label: kind === 'movie' || kind === 'series' ? 'Director / creator' : kind === 'anime' ? 'Studio' : 'Author', type: 'text' },
  { name: 'year', label: 'Year', type: 'number' },
  { name: 'progress', label: 'Progress', type: 'number' },
  { name: 'total', label: 'Total', type: 'number', hint: 'pages, episodes, chapters…' },
  { name: 'unit', label: 'Unit', type: 'text', default: kindOf(kind).unit },
  { name: 'visibility', label: 'Share with', type: 'select', options: VISIBILITY.map(({ value, label }) => ({ value, label })) },
  { name: 'cover', label: 'Cover', type: 'image', span: 2 },
  { name: 'tags', label: 'Tags', type: 'tags', hint: 'comma-separated, e.g. fantasy, self-help' },
  { name: 'review', label: 'Your thoughts', type: 'textarea' },
]

function Cover({ item, className }) {
  const K = kindOf(item.kind)
  const h = hueOf(item.title)
  return (
    <div className={cn('relative aspect-[2/3] overflow-hidden rounded-2xl', className)}>
      {item.cover ? (
        <img src={item.cover} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <div
          className="flex h-full w-full flex-col justify-between p-3"
          style={{ background: `linear-gradient(150deg, hsl(${h} 70% 46%), hsl(${(h + 50) % 360} 65% 24%))` }}
        >
          <K.icon size={20} className="text-white/80" />
          <p className="font-display text-[17px] leading-tight text-white drop-shadow">{item.title}</p>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/15" />
    </div>
  )
}

function ShelfCard({ item, onEdit, onUpdate, onDelete }) {
  const pct = item.total ? Math.min(100, Math.round((item.progress / item.total) * 100)) : item.status === 'done' ? 100 : 0
  const step = (d) => {
    const progress = Math.max(0, Math.min(item.total || Infinity, (item.progress || 0) + d))
    onUpdate({ progress, ...(item.status === 'planned' && d > 0 ? { status: 'in_progress' } : {}) })
  }
  return (
    <article className="glass-panel group flex flex-col gap-2.5 rounded-[22px] border border-hairline bg-surface p-2.5">
      <div className="relative">
        <Cover item={item} />
        <span
          className={cn(
            'absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10.5px] font-semibold backdrop-blur-md',
            item.status === 'done' ? 'bg-[#0aac23]/85 text-white' : item.status === 'in_progress' ? 'bg-[#338ced]/85 text-white' : 'bg-black/50 text-white/90',
          )}
        >
          {statusLabel(item.status, item.kind)}
        </span>
        <div className="absolute right-2 top-2 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
          <button type="button" onClick={onEdit} aria-label="Edit" className="grid h-7 w-7 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75">
            <Pencil size={12} />
          </button>
          <button type="button" onClick={onDelete} aria-label="Delete" className="grid h-7 w-7 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-danger">
            <Trash2 size={12} />
          </button>
        </div>
      </div>
      <div className="min-w-0 px-1">
        <p className="line-clamp-2 text-[13.5px] font-medium leading-snug text-ink" title={item.title}>
          {item.title}
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] text-muted">
          <VisibilityIcon value={item.visibility} size={11} />
          {[item.creator, item.year].filter(Boolean).join(' · ') || kindOf(item.kind).one}
        </p>
      </div>
      <div className="mt-auto space-y-2 px-1 pb-1">
        <Stars value={item.rating} onChange={(rating) => onUpdate({ rating })} />
        {item.total > 0 && item.status !== 'done' ? (
          <div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
              <div className="h-full rounded-full bg-gradient-to-r from-[#338ced] to-[#9887ef] transition-[width] duration-500" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted">
              <span className="tabular-nums">
                {item.progress}/{item.total} {item.unit}
              </span>
              <span className="flex gap-1">
                <button type="button" onClick={() => step(-1)} aria-label="Less" className="grid h-6 w-6 place-items-center rounded-lg border border-hairline-strong hover:text-ink">
                  <Minus size={11} />
                </button>
                <button type="button" onClick={() => step(1)} aria-label="More" className="grid h-6 w-6 place-items-center rounded-lg border border-hairline-strong bg-accent/15 text-accent hover:bg-accent hover:text-accent-contrast">
                  <Plus size={11} />
                </button>
              </span>
            </div>
          </div>
        ) : item.status !== 'done' ? (
          <button type="button" onClick={() => onUpdate({ status: 'done' })} className="flex w-full items-center justify-center gap-1 rounded-xl border border-hairline-strong py-1.5 text-[11.5px] text-ink-soft hover:border-[#0aac23] hover:text-[#0aac23]">
            <Check size={12} /> Mark finished
          </button>
        ) : null}
      </div>
    </article>
  )
}

function CommunityCard({ item, onLike, onSave, saving }) {
  return (
    <article className="glass-panel flex gap-3 rounded-[22px] border border-hairline bg-surface p-3">
      <Cover item={item} className="w-[92px] shrink-0 rounded-xl sm:w-[104px]" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 text-[11.5px] text-muted">
          <Avatar name={item.owner?.name} src={item.owner?.avatarUrl} size={20} />
          <span className="truncate">
            <b className="font-medium text-ink-soft">{item.owner?.name}</b> {item.status === 'done' ? 'finished' : item.status === 'in_progress' ? 'is on' : 'wants'}
          </span>
        </div>
        <p className="mt-1.5 line-clamp-2 font-display text-[16px] leading-tight text-ink">{item.title}</p>
        <p className="truncate text-[11.5px] text-muted">{[kindOf(item.kind).one, item.creator, item.year].filter(Boolean).join(' · ')}</p>
        {item.rating > 0 && <Stars value={item.rating} className="mt-1.5" />}
        {item.review && <p className="mt-1.5 line-clamp-2 text-[12.5px] italic text-ink-soft">“{item.review}”</p>}
        <div className="mt-auto flex items-center justify-between pt-2">
          <LikeButton liked={item.likedByMe} count={item.likeCount} onClick={() => onLike(item.id)} />
          <Button size="sm" variant="secondary" onClick={() => onSave(item.id)} loading={saving}>
            <Plus size={13} /> My list
          </Button>
        </div>
      </div>
    </article>
  )
}

export function Library() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'community' ? 'community' : 'shelf'
  const kind = params.get('kind') || null
  const [status, setStatus] = useState(null)
  const [q, setQ] = useState('')
  const [modal, setModal] = useState(null)
  const [saved, setSaved] = useState(null)

  const setParam = (k, v) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    setParams(next, { replace: true })
  }

  const filters = useMemo(() => {
    const f = {}
    if (kind) f.kind = kind
    if (status) f.status = status
    if (q.trim()) f.q = q.trim()
    return f
  }, [kind, status, q])
  const lib = useCollection('/library', 'item', filters)
  const community = useCommunity('/library', kind ? { kind } : {}, tab === 'community')
  const s = lib.stats

  const kindChips = [{ value: null, label: 'All', icon: LibraryBig, count: s?.total }, ...LIB_KINDS.map((k) => ({ ...k, count: s?.byKind?.[k.value]?.total || undefined }))]
  const formKind = modal?.edit?.kind || modal?.kind || kind || 'book'

  const submit = async (data) => {
    if (modal.edit) await lib.update({ id: modal.edit.id, data })
    else await lib.create(data)
    setModal(null)
  }

  const current = lib.items.filter((i) => i.status === 'in_progress')

  return (
    <div className="space-y-5">
      <PageHero
        page="library"
        eyebrow="Explore · Library"
        title="Stories you"
        accent="lived"
        subtitle="Books, novels, movies, series, anime and more: track what you're on, rate what you finished, and see what others love."
        actions={
          <Button size="sm" onClick={() => setModal({ kind: kind || 'book' })}>
            <Plus size={14} /> Add to library
          </Button>
        }
      >
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ['Finished this year', s?.doneThisYear ?? 0],
            [`On it now`, s?.byStatus?.in_progress ?? 0],
            ['Up next', s?.byStatus?.planned ?? 0],
            ['Avg rating', s?.avgRating ?? '–'],
          ].map(([label, v]) => (
            <div key={label} className="rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-white backdrop-blur-md">
              <p className="font-display text-[22px] leading-none tabular-nums">{typeof v === 'number' ? <CountUp value={v} /> : v}</p>
              <p className="mt-1 text-[11px] text-white/75">{label}</p>
            </div>
          ))}
        </div>
      </PageHero>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          value={tab}
          onChange={(v) => setParam('tab', v === 'community' ? 'community' : null)}
          options={[
            { value: 'shelf', label: 'My shelf', icon: LibraryBig },
            { value: 'community', label: 'Community', icon: UsersRound },
          ]}
        />
        {tab === 'shelf' && (
          <label className="glass-panel flex h-9 w-full items-center gap-2 rounded-xl border border-hairline bg-surface px-3 sm:w-64">
            <Search size={14} className="text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your library" className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-muted-soft" />
          </label>
        )}
      </div>

      <Chips options={kindChips} value={kind} onChange={(v) => setParam('kind', v)} />

      {tab === 'shelf' ? (
        <>
          {!kind && !status && !q && current.length > 0 && (
            <section className="glass-panel rounded-[22px] border border-hairline bg-surface p-4">
              <p className="eyebrow mb-3 flex items-center gap-1.5">
                <Sparkles size={12} /> Continue where you left off
              </p>
              <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
                {current.slice(0, 10).map((it) => {
                  const pct = it.total ? Math.round((it.progress / it.total) * 100) : 0
                  return (
                    <button key={it.id} type="button" onClick={() => setModal({ edit: it })} className="group flex w-[220px] shrink-0 items-center gap-3 rounded-2xl border border-hairline bg-surface-strong/40 p-2 text-left hover:border-accent/50">
                      <Cover item={it} className="w-12 rounded-lg" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-ink">{it.title}</p>
                        <p className="text-[11px] text-muted">{it.total ? `${pct}% · ${it.progress}/${it.total} ${it.unit}` : kindOf(it.kind).verb}</p>
                        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-strong">
                          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          <Chips
            options={[{ value: null, label: 'Any status' }, ...STATUS.map((x) => ({ ...x, count: s?.byStatus?.[x.value] || undefined }))]}
            value={status}
            onChange={setStatus}
          />

          {lib.isLoading ? (
            <div className="grid place-items-center py-16">
              <Spinner />
            </div>
          ) : lib.items.length === 0 ? (
            <div className="glass-panel grid place-items-center gap-3 rounded-[22px] border border-hairline bg-surface px-6 py-14 text-center">
              <LibraryBig size={28} className="text-accent" />
              <p className="font-display text-[20px] text-ink">Your shelf is empty</p>
              <p className="max-w-sm text-[13px] text-muted">Add the book you're reading, the anime you're watching or the movie you loved. It all shows up in My Brain.</p>
              <Button size="sm" onClick={() => setModal({ kind: kind || 'book' })}>
                <Plus size={14} /> Add your first
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-7">
              {lib.items.map((it) => (
                <ShelfCard
                  key={it.id}
                  item={it}
                  onEdit={() => setModal({ edit: it })}
                  onUpdate={(data) => lib.update({ id: it.id, data })}
                  onDelete={() => window.confirm(`Remove “${it.title}”?`) && lib.remove(it.id)}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <p className="text-[12.5px] text-muted">
            What other people share publicly, plus what your connections share with them. Set an item's <b className="text-ink-soft">Share with</b> to show it here.
          </p>
          {saved && <p className="rounded-xl border border-[#0aac23]/40 bg-[#0aac23]/10 px-3 py-2 text-[12.5px] text-ink">Added “{saved}” to your shelf as Up next.</p>}
          {community.isLoading ? (
            <div className="grid place-items-center py-16">
              <Spinner />
            </div>
          ) : community.items.length === 0 ? (
            <div className="glass-panel rounded-[22px] border border-hairline bg-surface px-6 py-14 text-center text-[13px] text-muted">Nothing shared yet. Be the first: set one of your items to “Everyone”.</div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {community.items.map((it) => (
                <CommunityCard
                  key={it.id}
                  item={it}
                  onLike={community.like}
                  saving={community.savingId === it.id}
                  onSave={async (id) => {
                    await community.save(id)
                    setSaved(it.title)
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.edit ? `Edit ${kindOf(formKind).one.toLowerCase()}` : 'Add to library'} size="lg">
        {modal && (
          <DynamicForm
            key={modal.edit?.id || formKind}
            fields={fields(formKind)}
            initial={modal.edit || { kind: formKind, status: 'planned', visibility: 'private', unit: kindOf(formKind).unit }}
            onSubmit={submit}
            onCancel={() => setModal(null)}
            busy={lib.creating || lib.saving}
            submitLabel={modal.edit ? 'Save' : 'Add'}
          />
        )}
      </Modal>
    </div>
  )
}
