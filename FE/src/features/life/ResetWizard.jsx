import { useState } from 'react'
import { Check, Sparkles } from 'lucide-react'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { ImageUpload } from '../../components/ui/ImageUpload'
import { GalleryPicker } from './GalleryPicker'
import { AREAS } from './constants'
import { cn } from '../../lib/cn'

const STEPS = ['Look back', 'Three goals', 'One picture']

/**
 * End-of-year reset, ten calm minutes: see which habits bloomed most, set
 * three goals for next year, pin one picture to the vision board.
 */
export function ResetWizard({ open, onClose, year, bloomed = [], profile, onSave }) {
  const next = year + 1
  const [step, setStep] = useState(0)
  const [goals, setGoals] = useState(() => [0, 1, 2].map(() => ({ title: '', area: '' })))
  const [url, setUrl] = useState('')
  const [caption, setCaption] = useState('')
  const [saving, setSaving] = useState(false)
  const max = Math.max(1, ...bloomed.map((b) => b.count))

  const finish = async () => {
    setSaving(true)
    try {
      const existing = (profile?.goals || []).map((g) => ({
        id: g.id,
        year: g.year,
        title: g.title,
        area: g.area || '',
        progress: g.progress || 0,
        done: !!g.done,
      }))
      const fresh = goals.filter((g) => g.title.trim()).map((g) => ({ year: next, title: g.title.trim(), area: g.area, progress: 0, done: false }))
      const body = { goals: [...existing, ...fresh] }
      if (url) {
        body.board = [
          ...(profile?.board || []).map(({ url: u, caption: c, year: y }) => ({ url: u, caption: c, year: y })),
          { url, caption: caption.trim(), year: next },
        ]
      }
      await onSave(body)
      setStep(3)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Rest now, ${year}. ${next}, soft and slow.`} size="lg">
      <div className="mb-5 flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                'grid h-7 w-7 shrink-0 place-items-center rounded-full text-[12px] font-semibold',
                i < step || step === 3 ? 'bg-accent text-accent-contrast' : i === step ? 'bg-accent-subtle text-accent ring-1 ring-accent' : 'bg-surface-strong text-muted',
              )}
            >
              {i < step || step === 3 ? <Check size={13} /> : i + 1}
            </span>
            <span className={cn('text-[12px]', i === step ? 'text-ink' : 'text-muted')}>{s}</span>
            {i < STEPS.length - 1 && <span className="h-px flex-1 bg-hairline" />}
          </div>
        ))}
      </div>

      {step === 0 && (
        <div>
          <p className="font-display text-[22px] text-ink">
            Which habits <em className="text-accent">bloomed</em> most in {year}?
          </p>
          {bloomed.length === 0 ? (
            <p className="mt-3 text-[13px] text-muted">No habit check-ins this year yet. That’s okay: next year starts with a single day.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {bloomed.map((b, i) => (
                <li key={b.id} className="animate-rise" style={{ animationDelay: `${i * 80}ms` }}>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-ink">
                      {i === 0 && '🌸 '}
                      {b.name}
                    </span>
                    <span className="tabular-nums text-muted">{b.count} days</span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-surface-strong">
                    <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(b.count / max) * 100}%`, background: b.color || 'var(--accent)' }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {step === 1 && (
        <div>
          <p className="font-display text-[22px] text-ink">
            Three goals for <em className="text-accent">{next}</em>
          </p>
          <p className="mt-1 text-[13px] text-muted">Not ten. Three you’d be proud of.</p>
          <div className="mt-4 space-y-2.5">
            {goals.map((g, i) => (
              <div key={i} className="flex gap-2">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-strong font-display text-ink">{i + 1}</span>
                <input
                  value={g.title}
                  onChange={(e) => setGoals(goals.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                  maxLength={140}
                  placeholder={['Something for your body', 'Something for your work', 'Something for your heart'][i]}
                  className="h-10 min-w-0 flex-1 rounded-full border border-hairline-strong bg-surface-strong/50 px-4 text-[14px] text-ink outline-none focus:border-accent"
                />
                <select
                  value={g.area}
                  onChange={(e) => setGoals(goals.map((x, j) => (j === i ? { ...x, area: e.target.value } : x)))}
                  aria-label="Life area"
                  className="h-10 rounded-full border border-hairline-strong bg-surface-strong/50 px-2 text-[13px] text-ink"
                >
                  <option value="">Area</option>
                  {AREAS.map((a) => (
                    <option key={a.key} value={a.key}>
                      {a.emoji} {a.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <p className="font-display text-[22px] text-ink">
            Add one <em className="text-accent">picture</em> to your vision board
          </p>
          <div className="mt-4">
            <ImageUpload label="Picture" value={url} onChange={setUrl} />
            <GalleryPicker value={url} onPick={(u) => setUrl(u)} />
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={120}
              placeholder="Caption (optional)"
              className="mt-2 h-10 w-full rounded-full border border-hairline-strong bg-surface-strong/50 px-4 text-[14px] text-ink outline-none focus:border-accent"
            />
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="py-6 text-center">
          <Sparkles size={30} className="animate-pop mx-auto text-accent" />
          <p className="mt-3 font-display text-[26px] text-ink">
            Done. <em className="text-accent">{next}</em> is ready for you.
          </p>
          <p className="mt-1 text-[13px] text-muted">Your goals and picture are on the Vision &amp; Life page.</p>
        </div>
      )}

      <div className="mt-6 flex justify-between">
        {step > 0 && step < 3 ? (
          <Button variant="ghost" onClick={() => setStep(step - 1)}>
            Back
          </Button>
        ) : (
          <span />
        )}
        {step < 2 && <Button onClick={() => setStep(step + 1)}>Next</Button>}
        {step === 2 && (
          <Button onClick={finish} loading={saving}>
            Finish reset
          </Button>
        )}
        {step === 3 && <Button onClick={onClose}>Close</Button>}
      </div>
    </Modal>
  )
}
