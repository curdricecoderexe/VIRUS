/**
 * Pure study-timer state machine. Time is derived from wall-clock timestamps
 * (never from counting ticks), so a throttled background tab, a sleeping
 * laptop or a page reload can't make the timer drift.
 *
 * Timer shape:
 *   mode         'pomodoro' | 'stopwatch'
 *   phase        'focus' | 'short' | 'long'
 *   status       'idle' (ready) | 'running' | 'paused'
 *   segStart     ms timestamp the current running segment began, or null
 *   phaseElapsed ms already accumulated in this phase before segStart
 *   cycle        focus blocks completed this session (drives long breaks)
 *   session      null until the first Start; then running totals
 */

export const DEFAULT_SETTINGS = {
  focusMin: 25,
  shortMin: 5,
  longMin: 15,
  longEvery: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  sound: true,
  notify: false,
  dailyGoalMin: 120,
}

export const PHASE_LABEL = { focus: 'Focus', short: 'Short break', long: 'Long break' }

/** If a phase ended more than this long ago (tab asleep, user away), don't auto-start the next. */
const AWAY_MS = 60_000

export const MIN_SAVE_SECONDS = 60

export function phaseDurationMs(phase, s) {
  const min = phase === 'focus' ? s.focusMin : phase === 'short' ? s.shortMin : s.longMin
  return Math.max(1, Number(min) || 1) * 60_000
}

export function initialTimer(mode = 'pomodoro') {
  return { mode, phase: 'focus', status: 'idle', segStart: null, phaseElapsed: 0, cycle: 0, session: null }
}

function newSession(now, meta = {}) {
  return {
    startedAt: now,
    focusMs: 0,
    breakMs: 0,
    pomodoros: 0,
    interruptions: 0,
    subject: meta.subject || 'General',
    topic: meta.topic || '',
    topicRef: meta.topicRef || null,
    tasksCompleted: [],
    activeTaskId: meta.activeTaskId || null,
  }
}

export function elapsedOf(t, now) {
  return t.phaseElapsed + (t.status === 'running' && t.segStart ? Math.max(0, now - t.segStart) : 0)
}

/** Add `ms` of the current phase to the session totals. */
function credit(session, phase, ms) {
  if (!session || ms <= 0) return session
  return phase === 'focus'
    ? { ...session, focusMs: session.focusMs + ms }
    : { ...session, breakMs: session.breakMs + ms }
}

function nextPhase(phase, cycle, s) {
  if (phase !== 'focus') return 'focus'
  return cycle > 0 && cycle % Math.max(1, s.longEvery) === 0 ? 'long' : 'short'
}

export function start(t, now, meta) {
  if (t.status === 'running') return t
  return {
    ...t,
    status: 'running',
    segStart: now,
    session: t.session || newSession(now, meta),
  }
}

export function pause(t, now) {
  if (t.status !== 'running') return t
  const session =
    t.phase === 'focus' && t.session
      ? { ...t.session, interruptions: t.session.interruptions + 1 }
      : t.session
  return { ...t, status: 'paused', phaseElapsed: elapsedOf(t, now), segStart: null, session }
}

/**
 * Pomodoro only: roll over any phase(s) that have run out.
 * Returns { timer, events } — events are { type: 'phaseEnd', phase } for side effects.
 */
export function advance(t, s, now) {
  const events = []
  let cur = t
  for (let guard = 0; guard < 8; guard++) {
    if (cur.mode !== 'pomodoro' || cur.status !== 'running') break
    const dur = phaseDurationMs(cur.phase, s)
    if (elapsedOf(cur, now) < dur) break

    const endedAt = cur.segStart + (dur - cur.phaseElapsed)
    let session = credit(cur.session, cur.phase, dur)
    let cycle = cur.cycle
    if (cur.phase === 'focus') {
      cycle += 1
      session = { ...session, pomodoros: session.pomodoros + 1 }
    }
    events.push({ type: 'phaseEnd', phase: cur.phase, activeTaskId: session?.activeTaskId || null })

    const phase = nextPhase(cur.phase, cycle, s)
    const wantsAuto = phase === 'focus' ? s.autoStartFocus : s.autoStartBreaks
    const auto = wantsAuto && now - endedAt < AWAY_MS
    cur = {
      ...cur,
      phase,
      cycle,
      session,
      phaseElapsed: 0,
      status: auto ? 'running' : 'idle',
      segStart: auto ? endedAt : null,
    }
  }
  return { timer: cur, events }
}

/** Jump to the next phase, keeping whatever time was spent in this one. */
export function skip(t, s, now) {
  if (t.mode !== 'pomodoro' || !t.session) return t
  const session = credit(t.session, t.phase, elapsedOf(t, now))
  return {
    ...t,
    session,
    phase: nextPhase(t.phase, t.cycle, s),
    status: 'idle',
    segStart: null,
    phaseElapsed: 0,
  }
}

/** Close the session. Returns { timer, summary } — summary is null if nothing was started. */
export function finish(t, now) {
  if (!t.session) return { timer: initialTimer(t.mode), summary: null }
  const session = credit(t.session, t.phase, elapsedOf(t, now))
  const summary = {
    subject: session.subject,
    topic: session.topic,
    topicRef: session.topicRef || null,
    mode: t.mode,
    startedAt: new Date(session.startedAt).toISOString(),
    endedAt: new Date(now).toISOString(),
    focusSeconds: Math.round(session.focusMs / 1000),
    breakSeconds: Math.round(session.breakMs / 1000),
    pomodoros: session.pomodoros,
    interruptions: session.interruptions,
    tasksCompleted: session.tasksCompleted,
  }
  return { timer: initialTimer(t.mode), summary }
}

export function setMode(t, mode) {
  return t.session ? t : initialTimer(mode)
}

export function patchSession(t, patch) {
  return t.session ? { ...t, session: { ...t.session, ...patch } } : t
}

/** Live totals including the in-progress phase. */
export function liveTotals(t, now) {
  if (!t.session) return { focusMs: 0, breakMs: 0 }
  const e = elapsedOf(t, now)
  return {
    focusMs: t.session.focusMs + (t.phase === 'focus' ? e : 0),
    breakMs: t.session.breakMs + (t.phase === 'focus' ? 0 : e),
  }
}

export function fmtClock(ms) {
  const total = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const sec = total % 60
  const pad = (n) => String(n).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

export function fmtDuration(seconds = 0) {
  const s = Math.round(seconds)
  if (s < 60) return `${s}s`
  const h = Math.floor(s / 3600)
  const m = Math.round((s % 3600) / 60)
  if (!h) return `${m}m`
  return m ? `${h}h ${m}m` : `${h}h`
}
