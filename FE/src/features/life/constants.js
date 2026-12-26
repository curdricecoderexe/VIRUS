/** Shared, non-component helpers for the Today / Life pages. */

export const PHASES = ['dawn', 'day', 'dusk', 'night']

export function phaseFor(date = new Date()) {
  const h = date.getHours()
  if (h >= 5 && h < 10) return 'dawn'
  if (h >= 10 && h < 17) return 'day'
  if (h >= 17 && h < 20) return 'dusk'
  return 'night'
}

export function seasonFor(date = new Date()) {
  const m = date.getMonth()
  return m === 11 || m <= 1 ? 'winter' : 'warm'
}

export const isDarkPhase = (p) => p === 'dusk' || p === 'night'

export const MOODS = [
  { v: 1, e: '😣', label: 'Rough' },
  { v: 2, e: '😕', label: 'Low' },
  { v: 3, e: '😐', label: 'Okay' },
  { v: 4, e: '🙂', label: 'Good' },
  { v: 5, e: '😄', label: 'Great' },
]
export const MOOD_EMOJI = Object.fromEntries(MOODS.map((m) => [m.v, m.e]))


export function openItems(today) {
  if (!today) return 0
  const { log, habits = [], goals } = today
  const top3Open = 3 - (log.top3 || []).filter((t) => t.text && t.done).length
  const habitsOpen = habits.filter((h) => h.dueToday && !h.doneToday).length
  const waterOpen = Math.max(0, (goals?.waterGoal || 8) - (log.water || 0)) > 0 ? 1 : 0
  const sleepOpen = log.sleepMinutes == null ? 1 : 0
  const checkOpen = log.mood == null || log.energy == null ? 1 : 0
  return top3Open + habitsOpen + waterOpen + sleepOpen + checkOpen
}


export const AREAS = [
  { key: 'home', label: 'Home', emoji: '🏡', color: '#f4a261' },
  { key: 'body', label: 'Body', emoji: '🏋️', color: '#2a9d8f' },
  { key: 'mind', label: 'Mind', emoji: '🧘', color: '#8ab4f8' },
  { key: 'money', label: 'Money', emoji: '🪙', color: '#e9c46a' },
  { key: 'work', label: 'Work', emoji: '💼', color: '#a78bfa' },
  { key: 'love', label: 'Love', emoji: '❤️', color: '#ef6b8a' },
  { key: 'family', label: 'Family', emoji: '👨‍👩‍👧', color: '#f59e8b' },
  { key: 'fun', label: 'Fun', emoji: '🍿', color: '#7dd3c0' },
]
export const AREA_BY_KEY = Object.fromEntries(AREAS.map((a) => [a.key, a]))

/** Score → heat colour step (0–4) for consistency grids and the mood calendar. */
export function heatLevel(score) {
  if (score == null) return -1
  if (score <= 0) return 0
  if (score < 30) return 1
  if (score < 55) return 2
  if (score < 80) return 3
  return 4
}

export const MOOD_COLORS = { 1: '#7c86a8', 2: '#9bb0d6', 3: '#e8d4a2', 4: '#f6b97b', 5: '#f59e6b' }
