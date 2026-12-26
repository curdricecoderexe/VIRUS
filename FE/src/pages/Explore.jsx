import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import {
  BedDouble,
  CalendarRange,
  Check,
  Coffee,
  Compass,
  ExternalLink,
  Landmark,
  MapPin,
  Mountain,
  Pencil,
  Plane,
  Plus,
  Search,
  Trash2,
  UsersRound,
  UtensilsCrossed,
  Wallet,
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
import { SCENIC, photo } from '../lib/images'
import { post } from '../services/api'
import { cn } from '../lib/cn'

const KINDS = [
  { value: 'trip', label: 'Trips', one: 'Trip', icon: Plane },
  { value: 'food', label: 'Food spots', one: 'Food spot', icon: UtensilsCrossed },
  { value: 'cafe', label: 'Cafes', one: 'Cafe', icon: Coffee },
  { value: 'place', label: 'Places', one: 'Place', icon: Landmark },
  { value: 'activity', label: 'Activities', one: 'Activity', icon: Mountain },
  { value: 'stay', label: 'Stays', one: 'Stay', icon: BedDouble },
]
const kindOf = (k) => KINDS.find((x) => x.value === k) || KINDS[0]
const STATUS = [
  { value: 'wishlist', label: 'Wishlist' },
  { value: 'planned', label: 'Planned' },
  { value: 'visited', label: 'Been there' },
]
const inr = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`

function fieldsFor(kind) {
  const isTrip = kind === 'trip'
  const isFood = kind === 'food' || kind === 'cafe'
  return [
    { name: 'kind', label: 'Type', type: 'select', options: KINDS.map((k) => ({ value: k.value, label: k.one })) },
    { name: 'status', label: 'Status', type: 'select', options: STATUS },
    { name: 'title', label: isTrip ? 'Trip name' : 'Name', type: 'text', required: true, span: 2 },
    { name: 'city', label: 'City', type: 'text' },
    { name: 'country', label: 'Country', type: 'text' },
    ...(isTrip
      ? [
          { name: 'startDate', label: 'From', type: 'date' },
          { name: 'endDate', label: 'To', type: 'date' },
          { name: 'budget', label: 'Budget (₹)', type: 'number' },
          { name: 'spent', label: 'Spent so far (₹)', type: 'number' },
          { name: 'checklistText', label: 'Plan & packing checklist', type: 'textarea', rows: 4, hint: 'one item per line' },
        ]
      : []),
    ...(isFood
      ? [
          { name: 'cuisine', label: 'Cuisine', type: 'text' },
          { name: 'mustTry', label: 'Must try', type: 'text' },
        ]
      : []),
    ...(!isTrip ? [{ name: 'address', label: 'Address', type: 'text', span: 2 }] : []),
    { name: 'mapsUrl', label: 'Maps link', type: 'text', span: 2 },
    { name: 'visibility', label: 'Share with', type: 'select', options: VISIBILITY.map(({ value, label }) => ({ value, label })) },
    { name: 'tags', label: 'Tags', type: 'tags', hint: 'beach, street food, trek…' },
    { name: 'cover', label: 'Photo', type: 'image', span: 2 },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ]
}

const coverOf = (p) => p.cover || photo(SCENIC[hueOf(p.title + p.city) % SCENIC.length], 640, 420)

function TripCard({ trip, onEdit, onCheck }) {
  const start = trip.startDate ? parseISO(trip.startDate) : null
  const end = trip.endDate ? parseISO(trip.endDate) : null
  const days = start ? differenceInCalendarDays(start, new Date()) : null
  const done = trip.checklist.filter((c) => c.done).length
  const pct = trip.checklist.length ? Math.round((done / trip.checklist.length) * 100) : 0
  const budgetPct = trip.budget ? Math.min(100, Math.round((trip.spent / trip.budget) * 100)) : 0
  return (
    <article className="glass-panel group relative overflow-hidden rounded-[24px] border border-hairline bg-surface">
      <div className="relative h-40 sm:h-44">
        <img src={coverOf(trip)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
          <Plane size={12} /> {days === null ? 'Dates TBD' : days > 0 ? `in ${days} day${days === 1 ? '' : 's'}` : days === 0 ? 'Today!' : trip.status === 'visited' ? 'Done' : 'On now'}
        </div>
        <button type="button" onClick={onEdit} aria-label="Edit trip" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-black/45 text-white backdrop-blur-md hover:bg-black/70">
          <Pencil size={13} />
        </button>
        <div className="absolute inset-x-3 bottom-3 text-white">
          <p className="font-display text-[22px] leading-tight drop-shadow">{trip.title}</p>
          <p className="flex items-center gap-1.5 text-[12px] text-white/85">
            <MapPin size={12} /> {[trip.city, trip.country].filter(Boolean).join(', ') || 'Somewhere new'}
            {start && (
              <>
                <CalendarRange size={12} className="ml-1.5" /> {format(start, 'd MMM')}
                {end ? ` – ${format(end, 'd MMM')}` : ''}
              </>
            )}
          </p>
        </div>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11.5px] text-muted">
            <span>Checklist</span>
            <span className="tabular-nums">
              {done}/{trip.checklist.length}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
            <div className="h-full rounded-full bg-[#00a888] transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
          <ul className="mt-2 max-h-28 space-y-1 overflow-y-auto pr-1">
            {trip.checklist.map((c) => (
              <li key={c._id || c.id}>
                <button type="button" onClick={() => onCheck(c._id || c.id)} className="flex w-full items-center gap-2 rounded-lg px-1 py-0.5 text-left text-[12.5px] hover:bg-surface-hover">
                  <span className={cn('grid h-4 w-4 shrink-0 place-items-center rounded-[5px] border', c.done ? 'border-[#00a888] bg-[#00a888] text-white' : 'border-hairline-strong')}>{c.done && <Check size={10} />}</span>
                  <span className={cn('truncate', c.done ? 'text-muted line-through' : 'text-ink-soft')}>{c.text}</span>
                </button>
              </li>
            ))}
            {!trip.checklist.length && <li className="text-[12px] text-muted">Add a packing or plan list from Edit.</li>}
          </ul>
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11.5px] text-muted">
            <span className="flex items-center gap-1">
              <Wallet size={12} /> Budget
            </span>
            <span className="tabular-nums">{trip.budget ? `${budgetPct}%` : '–'}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
            <div className={cn('h-full rounded-full transition-[width] duration-500', budgetPct > 90 ? 'bg-danger' : 'bg-[#d28e05]')} style={{ width: `${budgetPct}%` }} />
          </div>
          <p className="mt-2 font-display text-[20px] text-ink tabular-nums">
            {inr(trip.spent)} <span className="text-[12px] text-muted">of {inr(trip.budget)}</span>
          </p>
          {trip.notes && <p className="mt-1 line-clamp-2 text-[12px] text-muted">{trip.notes}</p>}
        </div>
      </div>
    </article>
  )
}

function PlaceCard({ place, onEdit, onDelete, onUpdate }) {
  const K = kindOf(place.kind)
  return (
    <article className="glass-panel group flex flex-col overflow-hidden rounded-[22px] border border-hairline bg-surface">
      <div className="relative aspect-[16/10]">
        <img src={coverOf(place)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-md">
          <K.icon size={11} /> {K.one}
        </span>
        <span
          className={cn(
            'absolute right-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold backdrop-blur-md',
            place.status === 'visited' ? 'bg-[#0aac23]/85 text-white' : place.status === 'planned' ? 'bg-[#338ced]/85 text-white' : 'bg-black/45 text-white/90',
          )}
        >
          {STATUS.find((s) => s.value === place.status)?.label}
        </span>
        <p className="absolute inset-x-3 bottom-2 truncate font-display text-[18px] text-white drop-shadow">{place.title}</p>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="flex items-center gap-1.5 truncate text-[12px] text-muted">
          <VisibilityIcon value={place.visibility} size={11} />
          <MapPin size={11} /> {[place.city, place.country].filter(Boolean).join(', ') || place.address || 'Add a location'}
        </p>
        {(place.cuisine || place.mustTry) && (
          <p className="truncate text-[12.5px] text-ink-soft">
            {place.cuisine}
            {place.mustTry && <span className="text-muted"> · try {place.mustTry}</span>}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between pt-1">
          <Stars value={place.rating} onChange={(rating) => onUpdate({ rating, ...(place.status !== 'visited' && rating ? { status: 'visited' } : {}) })} />
          <div className="flex items-center gap-0.5">
            {place.status !== 'visited' && (
              <button type="button" onClick={() => onUpdate({ status: 'visited' })} title="Mark as been there" className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-surface-hover hover:text-[#0aac23]">
                <Check size={14} />
              </button>
            )}
            {place.mapsUrl && (
              <a href={place.mapsUrl} target="_blank" rel="noreferrer" title="Open map" className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink">
                <ExternalLink size={13} />
              </a>
            )}
            <button type="button" onClick={onEdit} aria-label="Edit" className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink">
              <Pencil size={13} />
            </button>
            <button type="button" onClick={onDelete} aria-label="Delete" className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-surface-hover hover:text-danger">
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

export function Explore() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'community' ? 'community' : 'mine'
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
  const ex = useCollection('/explore', 'place', filters)
  const community = useCommunity('/explore', kind ? { kind } : {}, tab === 'community')
  const s = ex.stats

  const trips = ex.items.filter((p) => p.kind === 'trip' && p.status !== 'visited').sort((a, b) => (a.startDate || '9') < (b.startDate || '9') ? -1 : 1)
  const others = ex.items.filter((p) => !(p.kind === 'trip' && p.status !== 'visited'))
  const formKind = modal?.edit?.kind || modal?.kind || kind || 'trip'
  const nextDays = s?.nextTrip?.startDate ? differenceInCalendarDays(parseISO(s.nextTrip.startDate), new Date()) : null

  const submit = async ({ checklistText, ...data }) => {
    if (checklistText !== undefined) {
      const prev = new Map((modal.edit?.checklist || []).map((c) => [c.text, c.done]))
      data.checklist = String(checklistText || '')
        .split('\n')
        .map((t) => t.trim())
        .filter(Boolean)
        .map((text) => ({ text, done: prev.get(text) || false }))
    }
    if (modal.edit) await ex.update({ id: modal.edit.id, data })
    else await ex.create(data)
    setModal(null)
  }
  const toggleCheck = async (id, itemId) => {
    await post(`/explore/${id}/checklist/${itemId}/toggle`)
    ex.bump()
  }

  return (
    <div className="space-y-5">
      <PageHero
        page="explore"
        eyebrow="Explore"
        title="Go see the"
        accent="world"
        subtitle="Plan trips, save food spots and cafes, tick off places, and borrow ideas from people who've been."
        actions={
          <Button size="sm" onClick={() => setModal({ kind: kind || 'trip' })}>
            <Plus size={14} /> Add {kind ? kindOf(kind).one.toLowerCase() : 'plan'}
          </Button>
        }
      >
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ['Next trip', nextDays === null ? '–' : nextDays <= 0 ? 'now' : `${nextDays}d`],
            ['Places been', s?.byStatus?.visited ?? 0],
            ['Cities', s?.citiesVisited ?? 0],
            ['Wishlist', s?.byStatus?.wishlist ?? 0],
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
            { value: 'mine', label: 'My plans', icon: Compass },
            { value: 'community', label: 'Community', icon: UsersRound },
          ]}
        />
        {tab === 'mine' && (
          <label className="glass-panel flex h-9 w-full items-center gap-2 rounded-xl border border-hairline bg-surface px-3 sm:w-64">
            <Search size={14} className="text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search places, cities…" className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-muted-soft" />
          </label>
        )}
      </div>

      <Chips options={[{ value: null, label: 'All', icon: Compass, count: s?.total }, ...KINDS.map((k) => ({ ...k, count: s?.byKind?.[k.value]?.total || undefined }))]} value={kind} onChange={(v) => setParam('kind', v)} />

      {tab === 'mine' ? (
        ex.isLoading ? (
          <div className="grid place-items-center py-16">
            <Spinner />
          </div>
        ) : ex.items.length === 0 && !status && !q ? (
          <div className="glass-panel grid place-items-center gap-3 rounded-[22px] border border-hairline bg-surface px-6 py-14 text-center">
            <Compass size={28} className="text-accent" />
            <p className="font-display text-[20px] text-ink">Where to next?</p>
            <p className="max-w-sm text-[13px] text-muted">Plan a trip with dates, a budget and a checklist, or save that biryani place a friend told you about. Everything shows up in My Brain.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button size="sm" onClick={() => setModal({ kind: 'trip' })}>
                <Plane size={14} /> Plan a trip
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setModal({ kind: 'food' })}>
                <UtensilsCrossed size={14} /> Save a food spot
              </Button>
            </div>
          </div>
        ) : (
          <>
            {trips.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-[20px] text-ink">Upcoming trips</h2>
                <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                  {trips.map((t) => (
                    <TripCard key={t.id} trip={t} onEdit={() => setModal({ edit: t })} onCheck={(itemId) => toggleCheck(t.id, itemId)} />
                  ))}
                </div>
              </section>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-[20px] text-ink">{kind ? kindOf(kind).label : 'Places & food'}</h2>
              <Chips options={[{ value: null, label: 'Any' }, ...STATUS.map((x) => ({ ...x, count: s?.byStatus?.[x.value] || undefined }))]} value={status} onChange={setStatus} />
            </div>
            {others.length ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {others.map((p) => (
                  <PlaceCard
                    key={p.id}
                    place={p}
                    onEdit={() => setModal({ edit: p })}
                    onUpdate={(data) => ex.update({ id: p.id, data })}
                    onDelete={() => window.confirm(`Remove “${p.title}”?`) && ex.remove(p.id)}
                  />
                ))}
              </div>
            ) : (
              <p className="glass-panel rounded-[22px] border border-hairline bg-surface px-6 py-10 text-center text-[13px] text-muted">Nothing here with these filters.</p>
            )}
          </>
        )
      ) : (
        <>
          <p className="text-[12.5px] text-muted">
            Trips and spots other people share. Tap <b className="text-ink-soft">Save</b> to add one to your wishlist.
          </p>
          {saved && <p className="rounded-xl border border-[#0aac23]/40 bg-[#0aac23]/10 px-3 py-2 text-[12.5px] text-ink">Saved “{saved}” to your wishlist.</p>}
          {community.isLoading ? (
            <div className="grid place-items-center py-16">
              <Spinner />
            </div>
          ) : community.items.length === 0 ? (
            <div className="glass-panel rounded-[22px] border border-hairline bg-surface px-6 py-14 text-center text-[13px] text-muted">Nothing shared yet. Set a place's “Share with” to Everyone to start the feed.</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {community.items.map((p) => (
                <article key={p.id} className="glass-panel flex flex-col overflow-hidden rounded-[22px] border border-hairline bg-surface">
                  <div className="relative aspect-[16/10]">
                    <img src={coverOf(p)} alt="" loading="lazy" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                    <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-black/45 py-0.5 pl-0.5 pr-2 text-[11px] text-white backdrop-blur-md">
                      <Avatar name={p.owner?.name} src={p.owner?.avatarUrl} size={18} /> {p.owner?.name}
                    </div>
                    <p className="absolute inset-x-3 bottom-2 truncate font-display text-[18px] text-white">{p.title}</p>
                  </div>
                  <div className="flex flex-1 flex-col gap-1 p-3">
                    <p className="truncate text-[12px] text-muted">
                      {kindOf(p.kind).one} · {[p.city, p.country].filter(Boolean).join(', ') || '—'}
                    </p>
                    {p.mustTry && <p className="truncate text-[12.5px] text-ink-soft">Try: {p.mustTry}</p>}
                    {p.rating > 0 && <Stars value={p.rating} />}
                    <div className="mt-auto flex items-center justify-between pt-1">
                      <LikeButton liked={p.likedByMe} count={p.likeCount} onClick={() => community.like(p.id)} />
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={community.savingId === p.id}
                        onClick={async () => {
                          await community.save(p.id)
                          setSaved(p.title)
                        }}
                      >
                        <Plus size={13} /> Save
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.edit ? `Edit ${kindOf(formKind).one.toLowerCase()}` : `New ${kindOf(formKind).one.toLowerCase()}`} size="lg">
        {modal && (
          <DynamicForm
            key={modal.edit?.id || formKind}
            fields={fieldsFor(formKind)}
            initial={
              modal.edit
                ? { ...modal.edit, checklistText: (modal.edit.checklist || []).map((c) => c.text).join('\n') }
                : { kind: formKind, status: formKind === 'trip' ? 'planned' : 'wishlist', visibility: 'private' }
            }
            onSubmit={submit}
            onCancel={() => setModal(null)}
            busy={ex.creating || ex.saving}
            submitLabel={modal.edit ? 'Save' : 'Add'}
          />
        )}
      </Modal>
    </div>
  )
}
