/** Group tasks into calendar-style due-date buckets, in display order. */
export const BUCKET_ORDER = ['Overdue', 'Today', 'Tomorrow', 'This week', 'Later', 'No due date']

function startOfDay(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export function bucketFor(task, now = new Date()) {
  if (!task.dueDate) return 'No due date'
  const today = startOfDay(now)
  const due = startOfDay(task.dueDate)
  const diffDays = Math.round((due - today) / 86400000)
  if (diffDays < 0) return task.status === 'DONE' ? 'Later' : 'Overdue'
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Tomorrow'
  if (diffDays <= 7) return 'This week'
  return 'Later'
}

export function groupByDue(tasks) {
  const now = new Date()
  const groups = Object.fromEntries(BUCKET_ORDER.map((b) => [b, []]))
  for (const t of tasks) groups[bucketFor(t, now)].push(t)
  return BUCKET_ORDER.map((label) => ({ label, tasks: groups[label] })).filter((g) => g.tasks.length)
}

/** Group by owning project (or "Standalone"), sorted by project name. */
export function groupByProject(tasks, projectName) {
  const map = new Map()
  for (const t of tasks) {
    const key = t.project || '__standalone__'
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(t)
  }
  return [...map.entries()]
    .map(([key, list]) => ({
      label: key === '__standalone__' ? 'Standalone' : projectName(key) || 'Unknown project',
      key,
      tasks: list,
    }))
    .sort((a, b) => {
      if (a.key === '__standalone__') return 1
      if (b.key === '__standalone__') return -1
      return a.label.localeCompare(b.label)
    })
}

export function groupByStatus(tasks, order, meta) {
  return order
    .map((s) => ({ label: meta[s]?.label ?? s, tasks: tasks.filter((t) => t.status === s) }))
    .filter((g) => g.tasks.length)
}
