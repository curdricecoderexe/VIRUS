import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { MapPin, Mail, Globe, FileText, Code2, ExternalLink } from 'lucide-react'
import { portfolioApi } from '../features/portfolio/api'
import { FullPageSpinner } from '../components/ui/Spinner'

const yr = (d) => (d ? format(new Date(d), 'MMM yyyy') : '')

export function PublicPortfolio() {
  const { handle } = useParams()
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-portfolio', handle],
    queryFn: () => portfolioApi.getPublic(handle),
    retry: false,
  })

  if (isLoading) return <FullPageSpinner />

  if (isError || !data) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg px-4 text-center">
        <div>
          <div className="font-mono text-3xl font-semibold text-ink">404</div>
          <p className="mt-2 text-sm text-muted">This portfolio doesn't exist or isn't public.</p>
        </div>
      </div>
    )
  }

  const p = data

  return (
    <div className="min-h-dvh bg-bg">
      <div className="mx-auto max-w-2xl px-5 py-14 sm:py-20">
        {/* Header */}
        <header className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          {p.avatarUrl && (
            <img
              src={p.avatarUrl}
              alt={p.name}
              className="h-16 w-16 rounded-full border border-hairline object-cover"
            />
          )}
          <div>
            <h1 className="text-2xl font-semibold text-ink">{p.name}</h1>
            {p.headline && <p className="mt-0.5 text-sm text-muted">{p.headline}</p>}
          </div>
        </header>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-muted">
          {p.location && (
            <span className="flex items-center gap-1.5"><MapPin size={13} /> {p.location}</span>
          )}
          {p.email && (
            <a href={`mailto:${p.email}`} className="flex items-center gap-1.5 hover:text-ink">
              <Mail size={13} /> {p.email}
            </a>
          )}
          {p.website && (
            <a href={p.website} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-ink">
              <Globe size={13} /> Website
            </a>
          )}
          {p.resumeUrl && (
            <a href={p.resumeUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-ink">
              <FileText size={13} /> Résumé
            </a>
          )}
        </div>

        {p.socials?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-3 text-[13px]">
            {p.socials.map((s, i) => (
              <a key={i} href={s.url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                {s.label}
              </a>
            ))}
          </div>
        )}

        {p.bio && (
          <p className="mt-6 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-soft">
            {p.bio}
          </p>
        )}

        <Section title="Skills" show={p.skills?.length}>
          <div className="flex flex-wrap gap-2">
            {p.skills.map((s) => (
              <span key={s.id} className="glass-panel rounded-[18px] border border-hairline bg-surface px-2.5 py-1 text-[13px] text-ink-soft">
                {s.name}
                {s.level ? <span className="ml-1.5 text-muted-soft">{s.level}/5</span> : null}
              </span>
            ))}
          </div>
        </Section>

        <Section title="Experience" show={p.experience?.length}>
          <div className="space-y-5">
            {p.experience.map((e) => (
              <div key={e.id}>
                <div className="text-[14px] font-medium text-ink">
                  {e.role} · <span className="text-ink-soft">{e.company}</span>
                </div>
                <div className="mt-0.5 text-[12px] text-muted">
                  {yr(e.startDate)} — {e.current ? 'Present' : yr(e.endDate) || '—'}
                  {e.location ? ` · ${e.location}` : ''}
                </div>
                {e.description && (
                  <p className="mt-1.5 whitespace-pre-wrap text-[13px] text-ink-soft">{e.description}</p>
                )}
                {e.technologies?.length > 0 && (
                  <div className="mt-1.5 text-[12px] text-muted-soft">{e.technologies.join(' · ')}</div>
                )}
              </div>
            ))}
          </div>
        </Section>

        <Section title="Projects" show={p.projects?.length}>
          <div className="space-y-4">
            {p.projects.map((pr) => (
              <div key={pr.id} className="glass-panel rounded-[18px] border border-hairline bg-surface p-4">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-medium text-ink">{pr.name}</span>
                  {pr.featured && (
                    <span className="rounded bg-accent-subtle px-1.5 py-0.5 text-[10px] font-semibold uppercase text-accent">
                      Featured
                    </span>
                  )}
                </div>
                {pr.description && (
                  <p className="mt-1.5 text-[13px] text-ink-soft">{pr.description}</p>
                )}
                {pr.technologies?.length > 0 && (
                  <div className="mt-2 text-[12px] text-muted-soft">{pr.technologies.join(' · ')}</div>
                )}
                <div className="mt-2.5 flex gap-3 text-[12px]">
                  {pr.repoUrl && (
                    <a href={pr.repoUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-accent hover:underline">
                      <Code2 size={12} /> Code
                    </a>
                  )}
                  {pr.deployUrl && (
                    <a href={pr.deployUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-accent hover:underline">
                      <ExternalLink size={12} /> Live
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Education" show={p.education?.length}>
          <div className="space-y-4">
            {p.education.map((e) => (
              <div key={e.id}>
                <div className="text-[14px] font-medium text-ink">
                  {[e.degree, e.field].filter(Boolean).join(', ') || e.institution}
                </div>
                <div className="mt-0.5 text-[12px] text-muted">
                  {e.institution} · {yr(e.startDate)} — {e.current ? 'Present' : yr(e.endDate) || '—'}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Achievements" show={p.achievements?.length}>
          <div className="space-y-3">
            {p.achievements.map((a) => (
              <div key={a.id}>
                <div className="text-[14px] font-medium text-ink">
                  {a.url ? (
                    <a href={a.url} target="_blank" rel="noreferrer" className="hover:underline">{a.title}</a>
                  ) : (
                    a.title
                  )}
                </div>
                <div className="mt-0.5 text-[12px] text-muted">
                  {[a.issuer, a.date ? yr(a.date) : ''].filter(Boolean).join(' · ')}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <footer className="mt-16 border-t border-hairline pt-5 text-[12px] text-muted-soft">
          Built with PersonalOS
        </footer>
      </div>
    </div>
  )
}

function Section({ title, show, children }) {
  if (!show) return null
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-soft">
        {title}
      </h2>
      {children}
    </section>
  )
}
