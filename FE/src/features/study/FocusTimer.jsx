import { useEffect, useMemo, useState } from 'react'
import { Bell, Coffee, Pause, Play, Settings2, SkipForward, Square, Trash2 } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Switch } from '../../components/ui/Switch'
import { cn } from '../../lib/cn'
import { useStudyTimer } from '../../context/StudyTimerContext'
import { flattenTree, topicMeta, useStudySubjects, useTopicTree } from './hooks'
import { PHASE_LABEL, fmtClock, fmtDuration } from './timerEngine'
import { dailyPhoto } from '../../lib/images'

const PHASE_COLOR = { focus: 'var(--color-accent, #4f8cff)', short: '#37c26b', long: '#a76bff' }

function Ring({ progress, color, children }) {
  const r = 108
  const c = 2 * Math.PI * r
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[280px]">
      <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90">
        <circle cx="120" cy="120" r={r} fill="none" stroke="var(--hairline-strong)" strokeWidth="8" />
        <circle
          cx="120"
          cy="120"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - progress)}
          style={{ transition: 'stroke-dashoffset 0.3s linear, stroke 0.3s' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}

export function FocusTimer({ onFinish }) {
  const t = useStudyTimer()
  const { timer, settings } = t
  const subjects = useStudySubjects()
  const { tree } = useTopicTree()
  const flat = useMemo(() => flattenTree(tree), [tree])
  const [draft, setDraft] = useState({ subject: '', topic: '', topicRef: null })
  const [showSettings, setShowSettings] = useState(false)

  const active = !!timer.session
  const running = timer.status === 'running'
  const subject = active ? timer.session.subject : draft.subject
  const topic = active ? timer.session.topic : draft.topic
  const topicRef = (active ? timer.session.topicRef : draft.topicRef) || ''
  const setFields = (patch) => (active ? t.updateSession(patch) : setDraft((d) => ({ ...d, ...patch })))
  // Typing a subject/topic by hand detaches the session from the syllabus node.
  const setField = (k, v) => setFields({ [k]: v, topicRef: null })
  const pickTopic = (id) => {
    const entry = flat.find((f) => f.id === id)
    setFields(entry ? topicMeta(entry) : { topicRef: null })
  }

  const draftMeta = () => ({
    subject: draft.subject.trim() || 'General',
    topic: draft.topic.trim(),
    topicRef: draft.topicRef,
  })
  const startOrResume = () => t.start(draftMeta())

  // Space toggles start/pause (ignored while typing).
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Space' || e.repeat) return
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || e.target?.isContentEditable) return
      e.preventDefault()
      if (running) t.pause()
      else t.start({ subject: draft.subject.trim() || 'General', topic: draft.topic.trim(), topicRef: draft.topicRef })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [running, t, draft])

  const color = timer.mode === 'pomodoro' ? PHASE_COLOR[timer.phase] : PHASE_COLOR.focus
  const label = timer.mode === 'pomodoro' ? PHASE_LABEL[timer.phase] : 'Focus'
  const untilLong = settings.longEvery - (timer.cycle % settings.longEvery)
  const startLabel = timer.status === 'paused' ? 'Resume' : active && timer.status === 'idle'
    ? `Start ${PHASE_LABEL[timer.phase].toLowerCase()}`
    : 'Start focus'

  return (
    <Card className="relative overflow-hidden p-5">
      <img
        src={dailyPhoto(undefined, 1000, 800)}
        alt=""
        aria-hidden
        className={`pointer-events-none absolute inset-0 -z-0 h-full w-full object-cover transition-opacity duration-1000 ${running ? 'opacity-25' : 'opacity-[.10]'}`}
        onError={(e) => (e.currentTarget.style.display = 'none')}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent to-[color:var(--bg)]/60" />
      <div className="relative">
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-hairline-strong bg-surface-strong/60 p-0.5" role="tablist">
          {['pomodoro', 'stopwatch'].map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={timer.mode === m}
              disabled={active && timer.mode !== m}
              onClick={() => t.setMode(m)}
              title={active && timer.mode !== m ? 'Finish the current session to switch' : undefined}
              className={cn(
                'rounded px-3 py-1 text-[12px] font-medium capitalize transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                timer.mode === m ? 'bg-surface-strong text-ink' : 'text-muted hover:text-ink',
              )}
            >
              {m}
            </button>
          ))}
        </div>
        <Button variant="ghost" size="icon" onClick={() => setShowSettings(true)} aria-label="Timer settings">
          <Settings2 size={16} />
        </Button>
      </div>

      {timer.mode === 'pomodoro' && (
        <div className="mt-4 flex justify-center gap-1.5">
          {['focus', 'short', 'long'].map((p) => (
            <span
              key={p}
              className={cn(
                'rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                timer.phase === p ? 'text-white' : 'bg-surface-strong text-muted',
              )}
              style={timer.phase === p ? { background: PHASE_COLOR[p] } : undefined}
            >
              {PHASE_LABEL[p]}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4">
        <Ring progress={t.progress} color={color}>
          <span className="text-[12px] font-medium uppercase tracking-wider text-muted">
            {timer.status === 'paused' ? 'Paused' : label}
          </span>
          <span
            className={cn('font-mono text-5xl font-semibold tabular-nums text-ink', timer.status === 'paused' && 'opacity-60')}
            aria-live="off"
          >
            {fmtClock(t.displayMs)}
          </span>
          {timer.mode === 'pomodoro' ? (
            <span className="mt-1 text-[12px] text-muted">
              Pomodoro #{timer.cycle + (timer.phase === 'focus' ? 1 : 0)} · long break in {untilLong}
            </span>
          ) : (
            <span className="mt-1 text-[12px] text-muted">counting up</span>
          )}
        </Ring>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {running ? (
          <Button size="lg" onClick={t.pause} className="min-w-36">
            <Pause size={16} /> Pause
          </Button>
        ) : (
          <Button size="lg" onClick={startOrResume} className="min-w-36">
            {timer.phase === 'focus' || timer.mode === 'stopwatch' ? <Play size={16} /> : <Coffee size={16} />}
            {startLabel}
          </Button>
        )}
        {active && timer.mode === 'pomodoro' && (
          <Button variant="secondary" size="lg" onClick={t.skip} title="Skip to the next phase">
            <SkipForward size={16} /> Skip
          </Button>
        )}
        {active && (
          <Button variant="secondary" size="lg" onClick={onFinish}>
            <Square size={14} /> Finish
          </Button>
        )}
      </div>
      <p className="mt-2 text-center text-[11px] text-muted-soft">
        Press <kbd className="rounded border border-hairline px-1 font-mono">Space</kbd> to start / pause · keeps running across pages and reloads
      </p>

      {flat.length > 0 && (
        <div className="mt-5 flex flex-col gap-1.5">
          <label htmlFor="study-topic-ref" className="text-[13px] font-medium text-ink-soft">
            Syllabus topic <span className="font-normal text-muted-soft">· time counts toward it in the topic tree</span>
          </label>
          <select
            id="study-topic-ref"
            value={topicRef}
            onChange={(e) => pickTopic(e.target.value)}
            className="h-10 rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-sm text-ink outline-none focus-visible:border-accent"
          >
            <option value="">— None —</option>
            {flat.map((f) => (
              <option key={f.id} value={f.id}>
                {'\u00A0\u00A0\u00A0'.repeat(f.depth)}
                {f.depth ? '└ ' : ''}
                {f.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className={cn('grid grid-cols-1 gap-3 sm:grid-cols-2', flat.length > 0 ? 'mt-3' : 'mt-5')}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="study-subject" className="text-[13px] font-medium text-ink-soft">Subject</label>
          <input
            id="study-subject"
            list="study-subjects"
            value={subject}
            placeholder="e.g. DSA, DBMS, React"
            onChange={(e) => setField('subject', e.target.value)}
            className="h-10 rounded-xl border border-hairline-strong bg-surface-strong/60 px-3 text-sm text-ink outline-none placeholder:text-muted-soft focus-visible:border-accent"
          />
          <datalist id="study-subjects">
            {subjects.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <Input label="Topic" value={topic} placeholder="What are you working on?" onChange={(e) => setField('topic', e.target.value)} />
      </div>

      {active && (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Focused" value={fmtDuration(t.totals.focusMs / 1000)} />
          <Stat label="Breaks" value={fmtDuration(t.totals.breakMs / 1000)} />
          <Stat label="Pomodoros" value={timer.session.pomodoros} />
          <Stat label="Pauses" value={timer.session.interruptions} />
        </div>
      )}

      {active && (
        <div className="mt-3 text-right">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Discard this session? The time will not be saved.')) t.discard()
            }}
            className="inline-flex items-center gap-1 text-[12px] text-muted hover:text-danger"
          >
            <Trash2 size={12} /> Discard session
          </button>
        </div>
      )}

      <TimerSettings open={showSettings} onClose={() => setShowSettings(false)} />
      </div>
    </Card>
  )
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-hairline bg-surface-strong/50 px-3 py-2">
      <div className="text-[11px] text-muted">{label}</div>
      <div className="text-sm font-semibold tabular-nums text-ink">{value}</div>
    </div>
  )
}

function TimerSettings({ open, onClose }) {
  const { settings, setSettings } = useStudyTimer()
  const num = (k, min, max) => ({
    type: 'number',
    min,
    max,
    value: settings[k],
    onChange: (e) => {
      const v = Math.round(Number(e.target.value))
      if (Number.isFinite(v)) setSettings({ [k]: Math.min(max, Math.max(min, v)) })
    },
  })
  const perm = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'

  return (
    <Modal open={open} onClose={onClose} title="Timer settings">
      <div className="space-y-4 p-4">
        <div className="grid grid-cols-3 gap-3">
          <Input label="Focus (min)" {...num('focusMin', 1, 180)} />
          <Input label="Short break" {...num('shortMin', 1, 60)} />
          <Input label="Long break" {...num('longMin', 1, 90)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Long break every" hint="focus blocks" {...num('longEvery', 2, 12)} />
          <Input label="Daily goal (min)" {...num('dailyGoalMin', 10, 960)} />
        </div>
        <div className="space-y-3">
          <Switch checked={settings.autoStartBreaks} onChange={(v) => setSettings({ autoStartBreaks: v })} label="Auto-start breaks" />
          <Switch checked={settings.autoStartFocus} onChange={(v) => setSettings({ autoStartFocus: v })} label="Auto-start focus after a break" />
          <Switch checked={settings.sound} onChange={(v) => setSettings({ sound: v })} label="Chime when a phase ends" />
          <Switch
            checked={settings.notify && perm === 'granted'}
            disabled={perm === 'denied' || perm === 'unsupported'}
            onChange={async (v) => {
              if (v && perm !== 'granted') {
                const res = await Notification.requestPermission()
                setSettings({ notify: res === 'granted' })
              } else setSettings({ notify: v })
            }}
            label="Desktop notification when a phase ends"
            description={perm === 'denied' ? 'Blocked in your browser settings' : undefined}
          />
        </div>
        <p className="flex items-center gap-1.5 text-[11px] text-muted-soft">
          <Bell size={12} /> If you come back after a phase ended more than a minute ago, the next one waits for you instead of auto-starting.
        </p>
      </div>
    </Modal>
  )
}
