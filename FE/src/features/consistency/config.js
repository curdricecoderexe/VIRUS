export const FREQUENCY = ['daily', 'weekly', 'monthly', 'yearly']
export const GOAL_TYPE = ['check', 'count', 'minutes', 'topics']
export const HABIT_TYPE = ['habit', 'learning']

/** Normalises `category` to an array of tags — habits created before the tags migration may still have a plain string. */
export const toTags = (v) => (Array.isArray(v) ? v : v ? [v] : [])

export const FREQUENCY_META = {
  daily: { label: 'Every day' },
  weekly: { label: 'Weekly (pick days)' },
  monthly: { label: 'Monthly' },
  yearly: { label: 'Yearly' },
}

export const GOAL_TYPE_META = {
  check: { label: 'Just check it off' },
  count: { label: 'Count (reps, pages…)' },
  minutes: { label: 'Minutes' },
  topics: { label: 'Topics' },
}

export const TYPE_META = {
  habit: { label: 'Habit' },
  learning: { label: 'Learning' },
}

/** Matches Date#getUTCDay (Sun=0 … Sat=6), Monday-first for display. */
export const WEEKDAYS = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 0, label: 'Sun' },
]

/** Palette offered in the habit form — always shown as a named swatch, never a raw hex string. */
export const HABIT_COLORS = [
  { value: '#4f8cff', name: 'Blue' },
  { value: '#37c26b', name: 'Green' },
  { value: '#e0a13a', name: 'Amber' },
  { value: '#ef6b6b', name: 'Red' },
  { value: '#a978ff', name: 'Purple' },
  { value: '#47c2ff', name: 'Sky' },
  { value: '#f27bb4', name: 'Pink' },
  { value: '#8b909a', name: 'Grey' },
]

const targetHint = (v) => {
  if (v.type === 'learning') return 'How many topics per day'
  if (v.frequency === 'weekly') return 'Times per week'
  if (v.frequency === 'monthly') return 'Times per month'
  if (v.frequency === 'yearly') return 'Times per year'
  return 'Times per day'
}

export const habitFields = [
  { name: 'name', label: 'Habit', type: 'text', required: true, span: 2 },
  {
    name: 'type',
    label: 'Type',
    type: 'select',
    default: 'habit',
    options: HABIT_TYPE.map((v) => ({ value: v, label: TYPE_META[v].label })),
  },
  {
    name: 'frequency',
    label: 'Frequency',
    type: 'select',
    default: 'daily',
    options: FREQUENCY.map((v) => ({ value: v, label: FREQUENCY_META[v].label })),
  },
  {
    name: 'days',
    label: 'Days of week',
    type: 'weekdays',
    default: [],
    span: 2,
    showIf: (v) => v.frequency === 'weekly',
  },
  { name: 'target', label: 'Target', type: 'number', default: 1, hint: targetHint },
  {
    name: 'goalType',
    label: 'Goal type',
    type: 'select',
    default: 'check',
    options: GOAL_TYPE.map((v) => ({ value: v, label: GOAL_TYPE_META[v].label })),
  },
  { name: 'category', label: 'Tags', type: 'tags', hint: 'e.g. Health, Morning, Learning' },
  {
    name: 'color',
    label: 'Colour',
    type: 'color',
    default: '#4f8cff',
    span: 2,
    options: HABIT_COLORS,
  },
  { name: 'description', label: 'Notes', type: 'textarea' },
]
