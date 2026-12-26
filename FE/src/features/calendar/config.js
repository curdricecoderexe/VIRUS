export const FREQ = ['none', 'daily', 'weekly', 'monthly', 'yearly']
export const FREQ_LABEL = {
  none: 'Does not repeat',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
}

export const EVENT_COLORS = [
  '#4f8cff',
  '#37c26b',
  '#e0a13a',
  '#ef6b6b',
  '#a978ff',
  '#47c2ff',
  '#f27bb4',
  '#8b909a',
]

export const REMINDER_OPTIONS = [
  { value: '', label: 'No reminder' },
  { value: '0', label: 'At start time' },
  { value: '5', label: '5 minutes before' },
  { value: '10', label: '10 minutes before' },
  { value: '30', label: '30 minutes before' },
  { value: '60', label: '1 hour before' },
  { value: '1440', label: '1 day before' },
]

export const VIEWS = ['month', 'week', 'day', 'agenda']

/** Date <-> <input type="datetime-local"> value (local time, no seconds). */
export function toLocalInput(d) {
  const dt = new Date(d)
  const pad = (n) => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`
}
export function toLocalDateInput(d) {
  return toLocalInput(d).slice(0, 10)
}
export function fromLocalInput(v) {
  return new Date(v) // interpreted as local time by the browser
}
