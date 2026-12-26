import { format } from 'date-fns'

const yr = (d) => (d ? format(new Date(d), 'MMM yyyy') : '')
const range = (a, b, current) => `${yr(a)} — ${current ? 'Present' : yr(b) || '—'}`

const publicField = {
  name: 'public',
  label: 'Show on public portfolio',
  type: 'switch',
  span: 2,
  default: true,
}

export const SKILL_FIELDS = [
  { name: 'name', label: 'Skill', type: 'text', required: true },
  { name: 'category', label: 'Category', type: 'text', hint: 'e.g. Frontend' },
  { name: 'level', label: 'Level (1–5)', type: 'number' },
  { name: 'years', label: 'Years of experience', type: 'number' },
  publicField,
]

export const EXPERIENCE_FIELDS = [
  { name: 'company', label: 'Company', type: 'text', required: true },
  { name: 'role', label: 'Role', type: 'text', required: true },
  { name: 'location', label: 'Location', type: 'text' },
  { name: 'startDate', label: 'Start date', type: 'date' },
  { name: 'endDate', label: 'End date', type: 'date' },
  { name: 'current', label: 'I currently work here', type: 'switch' },
  { name: 'technologies', label: 'Technologies', type: 'tags', hint: 'comma-separated', span: 2 },
  { name: 'description', label: 'Description', type: 'textarea' },
  publicField,
]

export const EDUCATION_FIELDS = [
  { name: 'institution', label: 'Institution', type: 'text', required: true },
  { name: 'degree', label: 'Degree', type: 'text' },
  { name: 'field', label: 'Field of study', type: 'text' },
  { name: 'startDate', label: 'Start date', type: 'date' },
  { name: 'endDate', label: 'End date', type: 'date' },
  { name: 'current', label: 'Currently studying here', type: 'switch' },
  { name: 'description', label: 'Description', type: 'textarea' },
  publicField,
]

export const ACHIEVEMENT_FIELDS = [
  { name: 'title', label: 'Title', type: 'text', required: true },
  { name: 'issuer', label: 'Issuer', type: 'text' },
  { name: 'date', label: 'Date', type: 'date' },
  { name: 'url', label: 'Link', type: 'text' },
  { name: 'certificateUrl', label: 'Certificate URL', type: 'text' },
  { name: 'description', label: 'Description', type: 'textarea' },
  publicField,
]

export const PROJECT_STATUS_OPTIONS = [
  'PLANNED',
  'ACTIVE',
  'ON_HOLD',
  'COMPLETED',
  'ARCHIVED',
].map((v) => ({ value: v, label: v.replace('_', ' ').toLowerCase() }))

export const PROJECT_FIELDS = [
  { name: 'name', label: 'Project name', type: 'text', required: true },
  { name: 'status', label: 'Status', type: 'select', options: PROJECT_STATUS_OPTIONS, default: 'ACTIVE' },
  { name: 'description', label: 'Description', type: 'textarea' },
  { name: 'technologies', label: 'Technologies', type: 'tags', hint: 'comma-separated', span: 2 },
  { name: 'repoUrl', label: 'GitHub URL', type: 'text' },
  { name: 'deployUrl', label: 'Live URL', type: 'text' },
  { name: 'startDate', label: 'Start date', type: 'date' },
  { name: 'endDate', label: 'End date', type: 'date' },
  { name: 'images', label: 'Images', type: 'images', span: 2 },
  { name: 'featured', label: 'Featured', type: 'switch' },
  { name: 'public', label: 'Show on public portfolio', type: 'switch' },
]

export const renderers = {
  skills: (s) => (
    <div>
      <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
        {s.name}
        {s.category && <span className="text-muted-soft">· {s.category}</span>}
      </div>
      <div className="mt-0.5 text-[12px] text-muted">
        Level {s.level}/5{s.years ? ` · ${s.years} yr` : ''}
      </div>
    </div>
  ),
  experience: (e) => (
    <div>
      <div className="text-[13px] font-medium text-ink">
        {e.role} · <span className="text-ink-soft">{e.company}</span>
      </div>
      <div className="mt-0.5 text-[12px] text-muted">
        {range(e.startDate, e.endDate, e.current)}
        {e.location ? ` · ${e.location}` : ''}
      </div>
      {e.technologies?.length > 0 && (
        <div className="mt-1 text-[12px] text-muted-soft">{e.technologies.join(' · ')}</div>
      )}
    </div>
  ),
  education: (e) => (
    <div>
      <div className="text-[13px] font-medium text-ink">
        {[e.degree, e.field].filter(Boolean).join(', ') || e.institution}
      </div>
      <div className="mt-0.5 text-[12px] text-muted">
        {e.institution} · {range(e.startDate, e.endDate, e.current)}
      </div>
    </div>
  ),
  achievements: (a) => (
    <div>
      <div className="text-[13px] font-medium text-ink">{a.title}</div>
      <div className="mt-0.5 text-[12px] text-muted">
        {[a.issuer, a.date ? yr(a.date) : ''].filter(Boolean).join(' · ')}
      </div>
    </div>
  ),
  projects: (p) => (
    <div>
      <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
        {p.name}
        {p.featured && (
          <span className="rounded bg-accent-subtle px-1.5 py-0.5 text-[10px] font-semibold uppercase text-accent">
            Featured
          </span>
        )}
        <span className="text-[11px] font-normal lowercase text-muted-soft">{p.status}</span>
      </div>
      {p.technologies?.length > 0 && (
        <div className="mt-1 text-[12px] text-muted-soft">{p.technologies.join(' · ')}</div>
      )}
    </div>
  ),
}
