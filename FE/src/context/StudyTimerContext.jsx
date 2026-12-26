import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { post } from '../services/api'
import { invalidateStudy } from '../features/study/hooks'
import * as E from '../features/study/timerEngine'

const TIMER_KEY = 'pos.study.timer.v1'
const SETTINGS_KEY = 'pos.study.settings.v1'

const StudyTimerContext = createContext(null)

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}

/** Three soft beeps. The AudioContext is created on a user click (Start) so browsers allow it. */
function chime(ctx) {
  if (!ctx) return
  try {
    if (ctx.state === 'suspended') ctx.resume()
    const t0 = ctx.currentTime
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = i === 2 ? 1046 : 880
      const at = t0 + i * 0.28
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.24)
      osc.connect(gain).connect(ctx.destination)
      osc.start(at)
      osc.stop(at + 0.25)
    }
  } catch {
    /* audio is best-effort */
  }
}

function notify(title, body) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, tag: 'study-timer', silent: true })
    }
  } catch {
    /* notifications are best-effort */
  }
}

export function StudyTimerProvider({ children }) {
  const qc = useQueryClient()
  const [settings, setSettingsState] = useState(() => load(SETTINGS_KEY, E.DEFAULT_SETTINGS))
  const [timer, setTimer] = useState(() => load(TIMER_KEY, E.initialTimer()))
  const [now, setNow] = useState(() => Date.now())
  const audioRef = useRef(null)
  // Latest values for callbacks/effects without re-subscribing.
  const settingsRef = useRef(settings)
  const timerRef = useRef(timer)
  useEffect(() => {
    settingsRef.current = settings
    timerRef.current = timer
  })

  // Persist.
  useEffect(() => {
    localStorage.setItem(TIMER_KEY, JSON.stringify(timer))
  }, [timer])
  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  }, [settings])

  // Tick only while running; re-sync immediately when the tab becomes visible.
  useEffect(() => {
    if (timer.status !== 'running') return undefined
    const id = setInterval(() => setNow(Date.now()), 250)
    const onVis = () => setNow(Date.now())
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [timer.status])

  // Roll over finished pomodoro phases + fire side effects.
  useEffect(() => {
    if (timer.mode !== 'pomodoro' || timer.status !== 'running') return
    const { timer: next, events } = E.advance(timer, settingsRef.current, now)
    if (!events.length) return
    setTimer(next)
    const s = settingsRef.current
    for (const ev of events) {
      if (ev.phase === 'focus' && ev.activeTaskId) {
        post(`/study/tasks/${ev.activeTaskId}/pomodoro`).then(() => invalidateStudy(qc), () => {})
      }
    }
    const last = events[events.length - 1]
    if (s.sound) chime(audioRef.current)
    if (s.notify) {
      notify(
        last.phase === 'focus' ? 'Focus block done 🎯' : 'Break over',
        last.phase === 'focus' ? `Time for a ${E.PHASE_LABEL[next.phase].toLowerCase()}.` : 'Back to focus.',
      )
    }
  }, [now, timer, qc])

  // Live numbers.
  const elapsedMs = E.elapsedOf(timer, now)
  const durationMs = timer.mode === 'pomodoro' ? E.phaseDurationMs(timer.phase, settings) : null
  const remainingMs = durationMs ? Math.max(0, durationMs - elapsedMs) : null
  const displayMs = timer.mode === 'pomodoro' ? remainingMs : elapsedMs
  const progress = durationMs ? Math.min(1, elapsedMs / durationMs) : (elapsedMs % 3_600_000) / 3_600_000
  const totals = E.liveTotals(timer, now)

  // Tab title shows the clock while a session is going.
  useEffect(() => {
    if (!timer.session) return undefined
    const base = document.title.replace(/^[^·]*· /, '')
    const label = timer.mode === 'pomodoro' ? E.PHASE_LABEL[timer.phase] : 'Studying'
    const icon = timer.status === 'running' ? '▶' : '⏸'
    document.title = `${icon} ${E.fmtClock(displayMs)} ${label} · ${base}`
    return () => {
      document.title = base
    }
  }, [timer.session, timer.mode, timer.phase, timer.status, displayMs])

  const ensureAudio = () => {
    if (!audioRef.current) {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (Ctx) audioRef.current = new Ctx()
    }
    if (audioRef.current?.state === 'suspended') audioRef.current.resume()
  }

  const start = useCallback((meta) => {
    ensureAudio()
    const t = Date.now()
    setNow(t)
    setTimer((cur) => E.start(cur, t, meta))
  }, [])
  const pause = useCallback(() => {
    const t = Date.now()
    setNow(t)
    setTimer((cur) => E.pause(cur, t))
  }, [])
  const skip = useCallback(() => {
    const t = Date.now()
    setNow(t)
    setTimer((cur) => E.skip(cur, settingsRef.current, t))
  }, [])
  /** Stops the clock and returns the summary to save (or null). */
  const finish = useCallback(() => {
    const t = Date.now()
    const { timer: next, summary } = E.finish(timerRef.current, t)
    setNow(t)
    setTimer(next)
    return summary
  }, [])
  const discard = useCallback(() => setTimer((cur) => E.initialTimer(cur.mode)), [])
  const setMode = useCallback((mode) => setTimer((cur) => E.setMode(cur, mode)), [])
  const updateSession = useCallback((patch) => setTimer((cur) => E.patchSession(cur, patch)), [])
  const recordTaskDone = useCallback(
    (task, isDone) =>
      setTimer((cur) => {
        if (!cur.session) return cur
        const rest = cur.session.tasksCompleted.filter((x) => x.task !== task.id)
        return E.patchSession(cur, {
          tasksCompleted: isDone ? [...rest, { task: task.id, title: task.title }] : rest,
        })
      }),
    [],
  )
  const setSettings = useCallback((patch) => setSettingsState((s) => ({ ...s, ...patch })), [])

  const value = useMemo(
    () => ({
      settings,
      setSettings,
      timer,
      elapsedMs,
      durationMs,
      remainingMs,
      displayMs,
      progress,
      totals,
      start,
      pause,
      skip,
      finish,
      discard,
      setMode,
      updateSession,
      recordTaskDone,
    }),
    [settings, setSettings, timer, elapsedMs, durationMs, remainingMs, displayMs, progress, totals, start, pause, skip, finish, discard, setMode, updateSession, recordTaskDone],
  )

  return <StudyTimerContext.Provider value={value}>{children}</StudyTimerContext.Provider>
}

export function useStudyTimer() {
  const ctx = useContext(StudyTimerContext)
  if (!ctx) throw new Error('useStudyTimer must be used within StudyTimerProvider')
  return ctx
}
