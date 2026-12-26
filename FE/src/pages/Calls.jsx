import { useMemo, useState } from 'react'
import { format, isSameDay } from 'date-fns'
import {
  Plus,
  PhoneCall,
  Building2,
  Mail,
  Phone,
  ExternalLink,
  Pencil,
  Trash2,
  CalendarClock,
  Check,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Spinner } from '../components/ui/Spinner'
import { DynamicForm } from '../features/portfolio/DynamicForm'
import { cn } from '../lib/cn'
import {
  useContacts,
  useContact,
  useTimeline,
  useInteractionMutations,
} from '../features/calls/hooks'
import { PageHero } from '../components/motion/PageHero'
import { EmptyCard } from '../components/ui/EmptyCard'

const TYPES = ['CALL', 'MEETING', 'EMAIL', 'INTERVIEW', 'NETWORKING', 'OTHER']
const TYPE_LABEL = (t) => t.charAt(0) + t.slice(1).toLowerCase()

const contactFields = [
  { name: 'name', label: 'Name', type: 'text', required: true, span: 2 },
  { name: 'company', label: 'Company', type: 'text' },
  { name: 'role', label: 'Role', type: 'text' },
  { name: 'email', label: 'Email', type: 'text' },
  { name: 'phone', label: 'Phone', type: 'text' },
  { name: 'linkedinUrl', label: 'LinkedIn URL', type: 'text', span: 2 },
  { name: 'tags', label: 'Tags', type: 'tags', hint: 'comma-separated', span: 2 },
  { name: 'notes', label: 'Notes', type: 'textarea' },
]

export function Calls() {
  const [tab, setTab] = useState('contacts')
  const [contactModal, setContactModal] = useState(null) // { new } | { edit } | null
  const [openContact, setOpenContact] = useState(null) // id
  const [logFor, setLogFor] = useState(null) // contactId | 'pick'

  const contacts = useContacts()

  return (
    <div className="space-y-5">
      <PageHero
        page="calls"
        eyebrow="People"
        title="Your"
        accent="people"
        subtitle={<>Contacts and your interaction history.</>}
        actions={
          <>
            <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setLogFor('pick')}>
            <PhoneCall size={14} /> Log interaction
            </Button>
            <Button size="sm" onClick={() => setContactModal({ new: true })}>
            <Plus size={14} /> New contact
            </Button>
            </div>
          </>
        }
      />

      <div className="flex gap-1 border-b border-hairline">
        {['contacts', 'timeline'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              '-mb-px border-b-2 px-3 py-2 text-[13px] font-medium capitalize transition-colors',
              tab === t ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'contacts' && (
        <ContactsList
          contacts={contacts}
          onOpen={setOpenContact}
          onEdit={(c) => setContactModal({ edit: c })}
          onLog={(id) => setLogFor(id)}
        />
      )}
      {tab === 'timeline' && <TimelineView onOpenContact={setOpenContact} />}

      {/* Contact create / edit */}
      <Modal
        open={!!contactModal}
        onClose={() => setContactModal(null)}
        title={contactModal?.edit ? 'Edit contact' : 'New contact'}
        size="lg"
      >
        {contactModal && (
          <DynamicForm
            fields={contactFields}
            initial={contactModal.edit ? { ...contactModal.edit, tags: contactModal.edit.tags || [] } : {}}
            onSubmit={async (data) => {
              if (contactModal.edit) await contacts.update({ id: contactModal.edit.id, data })
              else await contacts.create(data)
              setContactModal(null)
            }}
            onCancel={() => setContactModal(null)}
            busy={contacts.busy}
            submitLabel={contactModal.edit ? 'Save' : 'Add contact'}
          />
        )}
      </Modal>

      {/* Contact detail */}
      <ContactDetail
        id={openContact}
        onClose={() => setOpenContact(null)}
        onEdit={(c) => {
          setOpenContact(null)
          setContactModal({ edit: c })
        }}
        onLog={(id) => setLogFor(id)}
        onDeleted={() => setOpenContact(null)}
      />

      {/* Log interaction */}
      <LogInteraction
        open={!!logFor}
        contactId={logFor === 'pick' ? null : logFor}
        contacts={contacts.items}
        onClose={() => setLogFor(null)}
      />
    </div>
  )
}

function initials(name) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
}

function ContactsList({ contacts, onOpen, onEdit, onLog }) {
  if (contacts.isLoading) return <div className="grid place-items-center py-16"><Spinner /></div>
  if (contacts.items.length === 0) {
    return (
      <EmptyCard seed="calls-0">
        <PhoneCall size={22} className="text-muted-soft" />
        <p className="text-[13px] text-muted">No contacts yet.</p>
      </EmptyCard>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {contacts.items.map((c) => (
        <Card key={c.id} className="p-3.5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-subtle text-[13px] font-semibold text-accent">
              {initials(c.name)}
            </span>
            <button onClick={() => onOpen(c.id)} className="min-w-0 flex-1 text-left">
              <div className="truncate text-[14px] font-medium text-ink">{c.name}</div>
              <div className="truncate text-[12px] text-muted-soft">
                {[c.role, c.company].filter(Boolean).join(' · ') || '—'}
              </div>
              <div className="mt-1 text-[11px] text-muted-soft">
                {c.lastInteractionAt
                  ? `Last contact ${format(new Date(c.lastInteractionAt), 'd MMM yyyy')}`
                  : 'No interactions yet'}
              </div>
            </button>
            <div className="flex shrink-0 flex-col gap-0.5">
              <button onClick={() => onLog(c.id)} className="rounded p-1.5 text-muted-soft hover:text-ink" title="Log interaction">
                <PhoneCall size={13} />
              </button>
              <button onClick={() => onEdit(c)} className="rounded p-1.5 text-muted-soft hover:text-ink" title="Edit">
                <Pencil size={13} />
              </button>
            </div>
          </div>
          {c.tags?.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1 text-[11px] text-muted-soft">
              {c.tags.slice(0, 4).map((t) => (
                <span key={t} className="rounded bg-surface-strong px-1.5 py-0.5">{t}</span>
              ))}
            </div>
          )}
        </Card>
      ))}
    </div>
  )
}

function ContactDetail({ id, onClose, onEdit, onLog, onDeleted }) {
  const { data, isLoading } = useContact(id)
  const contacts = useContacts()
  const im = useInteractionMutations()
  if (!id) return null
  const c = data?.contact
  const interactions = data?.interactions ?? []

  return (
    <Modal open={!!id} onClose={onClose} title={c?.name || 'Contact'} size="lg">
      {isLoading || !c ? (
        <div className="grid place-items-center py-10"><Spinner /></div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
            {c.company && <span key="co" className="flex items-center gap-1"><Building2 size={12} />{c.role ? `${c.role}, ` : ''}{c.company}</span>}
            {c.email && <a key="em" href={`mailto:${c.email}`} className="flex items-center gap-1 hover:text-ink"><Mail size={12} />{c.email}</a>}
            {c.phone && <span key="ph" className="flex items-center gap-1"><Phone size={12} />{c.phone}</span>}
            {c.linkedinUrl && <a key="li" href={c.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-accent hover:underline"><ExternalLink size={12} />LinkedIn</a>}
          </div>
          {c.notes && <p className="rounded-md bg-surface-strong p-2.5 text-[12px] text-muted">{c.notes}</p>}

          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-ink">Interactions ({interactions.length})</span>
            <Button size="sm" variant="secondary" onClick={() => onLog(c.id)}>
              <PhoneCall size={13} /> Log
            </Button>
          </div>

          {interactions.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-muted-soft">No interactions logged.</p>
          ) : (
            <div className="space-y-2">
              {interactions.map((it) => (
                <InteractionRow key={it.id} it={it} onToggleFollowUp={() => im.update({ id: it.id, data: { followUpDone: !it.followUpDone } })} onDelete={() => im.remove(it.id)} />
              ))}
            </div>
          )}

          <div className="flex justify-between border-t border-hairline pt-3">
            <button
              onClick={async () => {
                if (confirm('Delete this contact and all its interactions?')) {
                  await contacts.remove(c.id)
                  onDeleted()
                }
              }}
              className="text-[12px] text-danger hover:underline"
            >
              Delete contact
            </button>
            <button onClick={() => onEdit(c)} className="text-[12px] text-accent hover:underline">
              Edit contact
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

function InteractionRow({ it, onToggleFollowUp, onDelete }) {
  const overdue = it.followUpDate && !it.followUpDone && new Date(it.followUpDate) <= new Date()
  return (
    <Card className="p-3">
      <div className="flex items-center gap-2">
        <span className="rounded bg-surface-strong px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted">
          {TYPE_LABEL(it.type)}
        </span>
        <span className="flex-1 truncate text-[13px] text-ink">{it.purpose || '—'}</span>
        <span className="shrink-0 text-[11px] text-muted-soft">{format(new Date(it.date), 'd MMM')}</span>
        <button onClick={onDelete} className="shrink-0 rounded p-1 text-muted-soft hover:text-danger" aria-label="Delete">
          <Trash2 size={12} />
        </button>
      </div>
      {(it.notes || it.outcome) && (
        <p className="mt-1 text-[12px] text-muted">
          {it.outcome && <span className="text-ink-soft">{it.outcome}. </span>}
          {it.notes}
        </p>
      )}
      {it.followUpDate && (
        <button
          onClick={onToggleFollowUp}
          className={cn(
            'mt-1.5 flex items-center gap-1 text-[11px]',
            it.followUpDone ? 'text-muted-soft line-through' : overdue ? 'text-danger' : 'text-warning',
          )}
        >
          {it.followUpDone ? <Check size={11} /> : <CalendarClock size={11} />}
          Follow up {format(new Date(it.followUpDate), 'd MMM')}
        </button>
      )}
    </Card>
  )
}

function TimelineView({ onOpenContact }) {
  const { data, isLoading } = useTimeline()
  const im = useInteractionMutations()

  const items = data?.items ?? []
  const followUps = data?.followUps ?? []

  const groups = useMemo(() => {
    const out = []
    for (const it of data?.items ?? []) {
      const key = format(new Date(it.date), 'yyyy-MM-dd')
      let g = out.find((x) => x.key === key)
      if (!g) {
        g = { key, date: new Date(it.date), items: [] }
        out.push(g)
      }
      g.items.push(it)
    }
    return out
  }, [data])

  if (isLoading) return <div className="grid place-items-center py-16"><Spinner /></div>
  if (items.length === 0) {
    return <Card className="p-10 text-center text-[13px] text-muted">No interactions logged yet.</Card>
  }

  return (
    <div className="space-y-5">
      {followUps.length > 0 && (
        <Card className="p-4">
          <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-ink">
            <CalendarClock size={13} /> Follow-ups ({followUps.length})
          </div>
          <div className="space-y-1.5">
            {followUps.map((f) => {
              const overdue = new Date(f.followUpDate) <= new Date()
              return (
                <div key={f.id} className="flex items-center gap-2 text-[12px]">
                  <button
                    onClick={() => im.update({ id: f.id, data: { followUpDone: true } })}
                    className="rounded border border-hairline-strong p-0.5 text-muted-soft hover:text-success"
                    title="Mark done"
                  >
                    <Check size={11} />
                  </button>
                  <button onClick={() => onOpenContact(f.contact?.id)} className="text-ink hover:text-accent">
                    {f.contact?.name}
                  </button>
                  <span className="flex-1 truncate text-muted">{f.purpose}</span>
                  <span className={cn('shrink-0', overdue ? 'text-danger' : 'text-muted-soft')}>
                    {format(new Date(f.followUpDate), 'd MMM')}
                  </span>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {groups.map((g) => (
        <div key={g.key} className="flex gap-4">
          <div className="w-14 shrink-0 pt-1 text-right">
            <div className={cn('text-lg font-semibold', isSameDay(g.date, new Date()) ? 'text-accent' : 'text-ink')}>
              {format(g.date, 'd')}
            </div>
            <div className="text-[11px] uppercase text-muted-soft">{format(g.date, 'MMM')}</div>
          </div>
          <div className="flex-1 space-y-2">
            {g.items.map((it) => (
              <Card key={it.id} className="p-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-surface-strong px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted">
                    {TYPE_LABEL(it.type)}
                  </span>
                  <button onClick={() => onOpenContact(it.contact?.id)} className="text-[13px] font-medium text-ink hover:text-accent">
                    {it.contact?.name || 'Unknown'}
                  </button>
                  {it.contact?.company && <span className="text-[11px] text-muted-soft">· {it.contact.company}</span>}
                </div>
                {it.purpose && <div className="mt-1 text-[12px] text-ink-soft">{it.purpose}</div>}
                {(it.notes || it.outcome) && (
                  <p className="mt-0.5 text-[12px] text-muted">
                    {it.outcome && <span className="text-ink-soft">{it.outcome}. </span>}
                    {it.notes}
                  </p>
                )}
              </Card>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function LogInteraction({ open, contactId, contacts, onClose }) {
  const im = useInteractionMutations()
  const fields = useMemo(
    () => [
      ...(contactId
        ? []
        : [
            {
              name: 'contact',
              label: 'Contact',
              type: 'select',
              required: true,
              options: contacts.map((c) => ({ value: c.id, label: c.name })),
            },
          ]),
      { name: 'type', label: 'Type', type: 'select', default: 'CALL', options: TYPES.map((t) => ({ value: t, label: TYPE_LABEL(t) })) },
      { name: 'date', label: 'Date', type: 'date', default: new Date().toISOString().slice(0, 10) },
      { name: 'purpose', label: 'Purpose', type: 'text', span: 2 },
      { name: 'outcome', label: 'Outcome', type: 'text', span: 2 },
      { name: 'notes', label: 'Notes', type: 'textarea' },
      { name: 'followUpDate', label: 'Follow-up date', type: 'date' },
    ],
    [contactId, contacts],
  )

  return (
    <Modal open={open} onClose={onClose} title="Log interaction" size="lg">
      {open && (
        <DynamicForm
          fields={fields}
          initial={{}}
          onSubmit={async (data) => {
            const payload = { ...data, contact: contactId || data.contact }
            if (!payload.followUpDate) delete payload.followUpDate
            await im.create(payload)
            onClose()
          }}
          onCancel={onClose}
          busy={im.busy}
          submitLabel="Log it"
        />
      )}
    </Modal>
  )
}
