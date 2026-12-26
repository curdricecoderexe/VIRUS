import { useState } from 'react'
import { Check, Sun, PenLine } from 'lucide-react'
import { Panel, Ring } from './Panel'
import { cn } from '../../lib/cn'
import { MOODS, openItems } from './constants'
import { CountUp } from '../../components/motion/CountUp'

/* ── Day score ─────────────────────────────────────────── */

const PART_LABEL = {
  top3: 'Top three',
  habits: 'Habits',
  water: 'Water',
  sleep: 'Sleep',
  focus: 'Focus',
  checkin: 'Check-in',
}

function scoreWord(s) {
  if (s >= 100) return 'The sun is up.'
  if (s >= 80) return 'Glowing.'
  if (s >= 55) return 'Moving.'
  if (s >= 25) return 'Warming up.'
  return 'Fresh start.'
}

export function ScoreCard({ today }) {
  const score = today?.score ?? 0
  const left = openItems(today)
  const full = score >= 100
  return (
    <Panel eyebrow="Day score" title={<>{scoreWord(score)} <span className="text-muted">{left ? `${left} left today.` : 'All done.'}</span></>}>
      <div className="flex items-center gap-5">
        <Ring value={score / 100} size={128} stroke={11} color={full ? '#f6b73c' : 'var(--accent)'}>
          <div>
            {full ? (
              <Sun size={34} className="mx-auto text-[#f6b73c] animate-pop" />
            ) : (
              <CountUp value={score} className="font-display text-[40px] leading-none text-ink tabular-nums" />
            )}
            <span className="mt-1 block text-[11px] text-muted">of 100</span>
          </div>
        </Ring>
        <ul className="min-w-0 flex-1 space-y-1.5">
          {(today?.breakdown || []).map((b) => (
            <li key={b.key} className="text-[12px]">
              <div className="flex justify-between text-muted">
                <span>{PART_LABEL[b.key]}</span>
                <span className="tabular-nums text-ink-soft">
                  {b.points}/{b.max}
                </span>
              </div>
              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-surface-strong">
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-700"
                  style={{ width: `${Math.round(b.ratio * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}

/* ── Top three ─────────────────────────────────────────── */

function pad3(items = []) {
  return [0, 1, 2].map((i) => ({ text: items[i]?.text || '', done: !!items[i]?.done }))
}

export function Top3Card({ log, onSave }) {
  const [items, setItems] = useState(() => pad3(log.top3))
  const save = (next) => onSave({ top3: next.map((t) => ({ text: t.text.trim(), done: t.done && !!t.text.trim() })) })

  const toggle = (i) => {
    if (!items[i].text.trim()) return
    const next = items.map((t, j) => (j === i ? { ...t, done: !t.done } : t))
    setItems(next)
    save(next)
  }
  const doneCount = items.filter((t) => t.done).length

  return (
    <Panel
      eyebrow="Only three"
      title={<>Today’s <em className="text-accent">top three</em></>}
      action={<span className="rounded-full bg-surface-strong px-2.5 py-1 text-[11px] tabular-nums text-muted">{doneCount}/3</span>}
    >
      <ol className="space-y-2">
        {items.map((t, i) => (
          <li
            key={i}
            className={cn(
              'flex items-center gap-3 rounded-2xl border border-hairline bg-surface-strong/60 px-3 py-2.5 transition-colors',
              t.done && 'border-transparent bg-accent-subtle',
            )}
          >
            <button
              onClick={() => toggle(i)}
              aria-label={t.done ? 'Mark not done' : 'Mark done'}
              className={cn(
                'grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition-all',
                t.done ? 'border-accent bg-accent text-accent-contrast' : 'border-hairline-strong hover:border-accent',
              )}
            >
              {t.done && <Check size={13} strokeWidth={3} className="animate-pop" />}
            </button>
            <input
              value={t.text}
              onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
              onBlur={() => save(items)}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              placeholder={['The one that matters most', 'Something for your future', 'Something just for you'][i]}
              maxLength={200}
              className={cn(
                'min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-muted-soft',
                t.done && 'text-muted line-through decoration-accent/60',
              )}
            />
          </li>
        ))}
      </ol>
    </Panel>
  )
}

/* ── Check-in: mood + energy ───────────────────────────── */

function energyLine(v) {
  if (v == null) return 'Slide to tell yourself the truth.'
  if (v < 25) return 'Running on fumes. Be gentle today.'
  if (v < 50) return 'Low battery. Pick one small win.'
  if (v < 75) return 'Steady. Good for focused work.'
  return 'Full tank. A good day for the hard thing.'
}

export function CheckInCard({ log, onSave }) {
  const [energy, setEnergy] = useState(log.energy)
  const commit = () => energy !== log.energy && energy != null && onSave({ energy })

  return (
    <Panel eyebrow="Check-in" title={<>How are you, <em className="text-accent">really?</em></>}>
      <div className="grid grid-cols-5 gap-1.5">
        {MOODS.map((m) => (
          <button
            key={m.v}
            onClick={() => onSave({ mood: log.mood === m.v ? null : m.v })}
            className={cn(
              'flex flex-col items-center gap-1 rounded-2xl border px-1 py-2 transition-all',
              log.mood === m.v
                ? 'border-accent bg-accent-subtle shadow-[0_6px_20px_-8px_var(--accent)]'
                : 'border-hairline bg-surface-strong/50 hover:-translate-y-0.5 hover:border-hairline-strong',
            )}
          >
            <span className={cn('text-[24px] transition-transform', log.mood === m.v && 'scale-110')}>{m.e}</span>
            <span className="text-[10.5px] text-muted">{m.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-hairline bg-surface-strong/50 p-3.5">
        <div className="flex items-baseline justify-between">
          <span className="font-display text-[17px] text-ink">Energy</span>
          <span className="font-display text-[26px] leading-none text-ink tabular-nums">
            {energy == null ? '—' : `${energy}%`}
          </span>
        </div>
        <p className="font-display text-[13px] italic text-muted">How much is in you today?</p>
        <div className="relative mt-3">
          <div className="pointer-events-none absolute inset-x-1 top-1/2 flex -translate-y-1/2 justify-between">
            {Array.from({ length: 21 }, (_, i) => (
              <span key={i} className={cn('w-px rounded-full bg-muted-soft/60', i % 5 ? 'h-2' : 'h-3.5')} />
            ))}
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={energy ?? 50}
            onChange={(e) => setEnergy(Number(e.target.value))}
            onPointerUp={commit}
            onKeyUp={commit}
            onBlur={commit}
            aria-label="Energy"
            className="energy-range relative w-full"
          />
        </div>
        <p className="mt-2 text-[12px] text-muted">{energyLine(energy)}</p>
      </div>
    </Panel>
  )
}

/* ── Journal: three good things + on your mind ─────────── */

export function GoodThingsCard({ log, onSave }) {
  const [things, setThings] = useState(() => [0, 1, 2].map((i) => log.goodThings?.[i] || ''))
  const [mind, setMind] = useState(log.onMind || '')
  const [saved, setSaved] = useState(false)

  const flash = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 1400)
  }
  const saveThings = () => {
    const clean = things.map((t) => t.trim())
    if (clean.join('\u0000') === [0, 1, 2].map((i) => log.goodThings?.[i] || '').join('\u0000')) return
    onSave({ goodThings: clean })
    flash()
  }
  const saveMind = () => {
    if (mind === (log.onMind || '')) return
    onSave({ onMind: mind })
    flash()
  }

  return (
    <Panel
      eyebrow="Evening pages"
      title={<>Three <em className="text-accent">good</em> things</>}
      action={saved && <span className="animate-pop text-[11px] text-success">Saved</span>}
    >
      <ol className="space-y-2">
        {things.map((t, i) => (
          <li key={i} className="flex items-center gap-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-surface-strong font-display text-[12px] text-muted">
              {i + 1}
            </span>
            <input
              value={t}
              onChange={(e) => setThings(things.map((x, j) => (j === i ? e.target.value : x)))}
              onBlur={saveThings}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              maxLength={300}
              placeholder={['Something small that made you smile…', 'Someone you appreciated…', 'Something you did well…'][i]}
              className="min-w-0 flex-1 border-b border-hairline bg-transparent py-1.5 text-[14px] text-ink outline-none placeholder:text-muted-soft focus:border-accent"
            />
          </li>
        ))}
      </ol>
      <div className="mt-4">
        <p className="mb-1.5 flex items-center gap-1.5 text-[12px] font-medium text-ink-soft">
          <PenLine size={13} className="text-accent" /> On your mind
        </p>
        <textarea
          value={mind}
          onChange={(e) => setMind(e.target.value)}
          onBlur={saveMind}
          rows={4}
          maxLength={5000}
          placeholder="Write freely. Nobody else will read this."
          className="w-full resize-none rounded-2xl border border-hairline bg-surface-strong/50 px-3.5 py-3 text-[14px] leading-relaxed text-ink outline-none placeholder:text-muted-soft focus:border-accent"
        />
      </div>
    </Panel>
  )
}
