import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { Plus, Video, Copy, Trash2, Clock, Zap, LogIn } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Spinner } from '../../components/ui/Spinner'
import { DynamicForm } from '../portfolio/DynamicForm'
import { useMeetings } from './hooks'
import { EmptyCard } from '../../components/ui/EmptyCard'

const fields = [
  { name: 'title', label: 'Title', type: 'text', required: true, span: 2 },
  { name: 'scheduledAt', label: 'Date & time', type: 'datetime', required: true },
  { name: 'durationMinutes', label: 'Duration (minutes)', type: 'number', default: 30 },
  {
    name: 'participantEmails',
    label: 'Participants',
    type: 'tags',
    hint: 'comma-separated emails — anyone with the link can join',
    span: 2,
  },
  { name: 'notes', label: 'Notes', type: 'textarea' },
]

export function MeetingsView() {
  const meetings = useMeetings()
  const [modalOpen, setModalOpen] = useState(false)
  const [code, setCode] = useState('')
  const navigate = useNavigate()

  const startNow = async () => {
    const res = await meetings.create({ title: 'Instant meeting', scheduledAt: new Date().toISOString(), durationMinutes: 60 })
    navigate(`/meet/${res.meeting.roomSlug}`)
  }
  const join = (e) => {
    e.preventDefault()
    const slug = code.trim().split('/meet/').pop().split(/[?#]/)[0]
    if (slug) navigate(`/meet/${slug}`)
  }

  return (
    <div className="space-y-4">
      <div className="glass-panel flex flex-col gap-3 rounded-[22px] border border-hairline bg-surface p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          <Button onClick={startNow} loading={meetings.busy}>
            <Zap size={14} /> Start now
          </Button>
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            <Plus size={14} /> Schedule
          </Button>
        </div>
        <form onSubmit={join} className="flex flex-1 gap-2 sm:justify-end">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste a meeting link or code"
            className="h-9 min-w-0 flex-1 rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-[13px] text-ink outline-none focus:border-accent sm:max-w-xs"
          />
          <Button type="submit" variant="secondary" disabled={!code.trim()}>
            <LogIn size={14} /> Join
          </Button>
        </form>
      </div>

      {meetings.isLoading ? (
        <div className="grid place-items-center py-16">
          <Spinner />
        </div>
      ) : meetings.items.length === 0 ? (
        <EmptyCard seed="meetingsview-0">
          <Video size={22} className="text-muted-soft" />
          <p className="text-[13px] text-muted">No meetings scheduled yet.</p>
        </EmptyCard>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {meetings.items.map((m) => (
            <MeetingCard key={m.id} meeting={m} onRemove={() => meetings.remove(m.id)} />
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New meeting" size="lg">
        {modalOpen && (
          <DynamicForm
            fields={fields}
            initial={{}}
            onSubmit={async (data) => {
              const { participantEmails, ...rest } = data
              const participants = (participantEmails || []).map((email) => ({ email }))
              await meetings.create({ ...rest, participants })
              setModalOpen(false)
            }}
            onCancel={() => setModalOpen(false)}
            busy={meetings.busy}
            submitLabel="Schedule"
          />
        )}
      </Modal>
    </div>
  )
}

function MeetingCard({ meeting, onRemove }) {
  const [copied, setCopied] = useState(false)

  const link = `${window.location.origin}/meet/${meeting.roomSlug}`
  const [now] = useState(() => Date.now())
  const live = Math.abs(new Date(meeting.scheduledAt) - now) < (meeting.durationMinutes || 30) * 60000
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard unavailable — the Join button still works
    }
  }

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 truncate text-[14px] font-medium text-ink">
            {live && <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#0aac23]" title="Happening now" />}
            {meeting.title}
          </p>
          <div className="mt-1 flex items-center gap-1 text-[12px] text-muted-soft">
            <Clock size={12} />
            {format(new Date(meeting.scheduledAt), 'd MMM yyyy · h:mm a')} · {meeting.durationMinutes}m
          </div>
          {meeting.participants?.length > 0 && (
            <p className="mt-1 truncate text-[11px] text-muted-soft">
              {meeting.participants.map((p) => p.email || p.name).filter(Boolean).join(', ')}
            </p>
          )}
        </div>
        <button
          onClick={onRemove}
          className="shrink-0 rounded p-1.5 text-muted-soft hover:text-danger"
          title="Delete"
        >
          <Trash2 size={13} />
        </button>
      </div>

      <div className="mt-3 flex gap-2">
        <Link
          to={`/meet/${meeting.roomSlug}`}
          className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-accent-hover to-accent text-[13px] font-medium text-accent-contrast hover:brightness-110"
        >
          <Video size={13} /> {live ? 'Join now' : 'Open room'}
        </Link>
        <Button variant="secondary" size="sm" onClick={copyLink}>
          <Copy size={13} /> {copied ? 'Copied' : 'Copy link'}
        </Button>
      </div>
    </Card>
  )
}
