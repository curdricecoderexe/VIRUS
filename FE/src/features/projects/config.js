export const TASK_STATUS = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE']
export const PRIORITY = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']

export const STATUS_META = {
  TODO: { label: 'To do', color: 'var(--muted)' },
  IN_PROGRESS: { label: 'In progress', color: 'var(--accent)' },
  BLOCKED: { label: 'Blocked', color: 'var(--danger)' },
  DONE: { label: 'Done', color: 'var(--success)' },
}

export const PRIORITY_META = {
  LOW: { label: 'Low', color: 'var(--muted-soft)' },
  MEDIUM: { label: 'Medium', color: 'var(--muted)' },
  HIGH: { label: 'High', color: 'var(--warning)' },
  URGENT: { label: 'Urgent', color: 'var(--danger)' },
}

export const PROJECT_STATUS_META = {
  PLANNED: { label: 'Planned', color: 'var(--muted)' },
  ACTIVE: { label: 'Active', color: 'var(--accent)' },
  ON_HOLD: { label: 'On hold', color: 'var(--warning)' },
  COMPLETED: { label: 'Completed', color: 'var(--success)' },
  ARCHIVED: { label: 'Archived', color: 'var(--muted-soft)' },
}

export const taskFields = [
  { name: 'title', label: 'Title', type: 'text', required: true, span: 2 },
  { name: 'status', label: 'Status', type: 'select', default: 'TODO', options: TASK_STATUS.map((v) => ({ value: v, label: STATUS_META[v].label })) },
  { name: 'priority', label: 'Priority', type: 'select', default: 'MEDIUM', options: PRIORITY.map((v) => ({ value: v, label: PRIORITY_META[v].label })) },
  { name: 'dueDate', label: 'Due date', type: 'date' },
  { name: 'estimatedMinutes', label: 'Estimate (min)', type: 'number' },
  { name: 'tags', label: 'Tags', type: 'tags', hint: 'comma-separated', span: 2 },
  { name: 'description', label: 'Description', type: 'textarea' },
]

export const projectFields = [
  { name: 'name', label: 'Project name', type: 'text', required: true, span: 2 },
  { name: 'status', label: 'Status', type: 'select', default: 'ACTIVE', options: Object.keys(PROJECT_STATUS_META).map((v) => ({ value: v, label: PROJECT_STATUS_META[v].label })) },
  { name: 'priority', label: 'Priority', type: 'select', default: 'MEDIUM', options: PRIORITY.map((v) => ({ value: v, label: PRIORITY_META[v].label })) },
  { name: 'description', label: 'Description', type: 'textarea' },
  { name: 'technologies', label: 'Technologies', type: 'tags', hint: 'comma-separated', span: 2 },
  { name: 'repoUrl', label: 'GitHub URL', type: 'text' },
  { name: 'deployUrl', label: 'Deployment URL', type: 'text' },
  { name: 'startDate', label: 'Start date', type: 'date' },
  { name: 'deadline', label: 'Deadline', type: 'date' },
  { name: 'featured', label: 'Featured on portfolio', type: 'switch' },
  { name: 'public', label: 'Show on public portfolio', type: 'switch' },
]

export const milestoneFields = [
  { name: 'title', label: 'Title', type: 'text', required: true, span: 2 },
  { name: 'dueDate', label: 'Due date', type: 'date' },
  { name: 'description', label: 'Description', type: 'textarea' },
]
