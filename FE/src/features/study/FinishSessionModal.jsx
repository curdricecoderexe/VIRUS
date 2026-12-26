import { useState } from 'react'
import { CheckCircle2, Star } from 'lucide-react'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Textarea } from '../../components/ui/Textarea'
import { cn } from '../../lib/cn'
import { MIN_SAVE_SECONDS, fmtDuration } from './timerEngine'

/** Shown after Finish: review, rate focus, add notes, then save. */
export function FinishSessionModal({ summary, onSave, onDiscard, saving }) {
  const [form, setForm] = useState(() => ({
    subject: summary?.subject || 'General',
    topic: summary?.topic || '',
    focusRating: 0,
    notes: '',
  }))
  const [error, setError] = useState('')
  if (!summary) return null

  const tooShort = summary.focusSeconds < MIN_SAVE_SECONDS
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const save = async () => {
    setError('')
    try {
      await onSave({
        ...summary,
        subject: form.subject.trim() || 'General',
        topic: form.topic.trim(),
        notes: form.notes.trim(),
        ...(form.focusRating ? { focusRating: form.focusRating } : {}),
        tasksCompleted: summary.tasksCompleted.map((x) => ({ task: x.task, title: x.title })),
      })
    } catch (err) {
      setError(err?.errors?.map((e) => e.message).join('; ') || err?.message || 'Could not save')
    }
  }

  return (
    <Modal
      open
      onClose={() => {
        if (tooShort || window.confirm('Close without saving this session?')) onDiscard()
      }}
      title="Session complete"
      size="md"
    >
      <div className="space-y-4 p-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          <Big label="Focused" value={fmtDuration(summary.focusSeconds)} />
          <Big label="Pomodoros" value={summary.pomodoros} />
          <Big label="Breaks" value={fmtDuration(summary.breakSeconds)} />
        </div>

        {tooShort ? (
          <p className="glass-panel rounded-[18px] border border-hairline bg-surface px-3 py-2 text-[13px] text-muted">
            Less than a minute of focus — too short to save.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Subject" value={form.subject} onChange={(e) => set('subject', e.target.value)} />
              <Input label="Topic" value={form.topic} onChange={(e) => set('topic', e.target.value)} />
            </div>

            <div>
              <span className="text-[13px] font-medium text-ink-soft">How focused were you?</span>
              <div className="mt-1.5 flex gap-1" role="radiogroup" aria-label="Focus rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={form.focusRating === n}
                    aria-label={`${n} out of 5`}
                    onClick={() => set('focusRating', form.focusRating === n ? 0 : n)}
                    className="rounded p-0.5"
                  >
                    <Star
                      size={22}
                      className={cn(n <= form.focusRating ? 'fill-amber-400 text-amber-400' : 'text-hairline-strong')}
                    />
                  </button>
                ))}
              </div>
            </div>

            {summary.tasksCompleted.length > 0 && (
              <div>
                <span className="text-[13px] font-medium text-ink-soft">Tasks done this session</span>
                <ul className="mt-1.5 space-y-1">
                  {summary.tasksCompleted.map((x) => (
                    <li key={x.task || x.title} className="flex items-center gap-2 text-[13px] text-ink">
                      <CheckCircle2 size={14} className="text-success" /> {x.title}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Textarea
              label="Notes"
              rows={3}
              placeholder="What did you learn? What's next?"
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
            />
          </>
        )}
        {error && <p className="text-[13px] text-danger">{error}</p>}
      </div>
      <div className="flex justify-end gap-2 border-t border-hairline px-4 py-3">
        <Button variant="ghost" onClick={onDiscard}>
          Discard
        </Button>
        {!tooShort && (
          <Button onClick={save} loading={saving}>
            Save session
          </Button>
        )}
      </div>
    </Modal>
  )
}

function Big({ label, value }) {
  return (
    <div className="glass-panel rounded-[18px] border border-hairline bg-surface px-2 py-3">
      <div className="text-lg font-semibold tabular-nums text-ink">{value}</div>
      <div className="text-[11px] text-muted">{label}</div>
    </div>
  )
}
