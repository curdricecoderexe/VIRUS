import React from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { PortfolioData } from '../lib/api';
import { Reveal } from './fx/Reveal';
import { SectionHeading } from './fx/SectionHeading';

function splitDescription(description: string): { summary: string; bullets: string[] } {
  const parts = description.split('\n\n');
  const summary = parts[0] || '';
  const bullets = parts
    .slice(1)
    .join('\n')
    .split('\n')
    .map((l) => l.replace(/^•\s*/, '').trim())
    .filter(Boolean);
  return { summary, bullets };
}

function fmtMonth(date?: string): string {
  if (!date) return '';
  return new Date(date).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

function fmtRange(start?: string, end?: string, current?: boolean): string {
  const from = fmtMonth(start);
  const to = current ? 'Present' : fmtMonth(end);
  return [from, to].filter(Boolean).join(' – ');
}

const Experience: React.FC<{ data: PortfolioData }> = ({ data }) => {
  if (!data.experience.length && !data.education.length) return null;

  return (
    <section id="experience" className="py-28 md:py-36 relative">
      <div className="container mx-auto px-6 md:px-10 relative z-10">
        <SectionHeading index="04" kicker="Career" title="Experience & Education" />

        {data.experience.length > 0 && (
          <div className="mb-20">
            <Reveal stagger={0.15} className="divide-y divide-line/10">
              {data.experience.map((exp) => {
                const { summary, bullets } = splitDescription(exp.description);
                return (
                  <div key={exp.id} className="grid md:grid-cols-12 gap-6 py-10">
                    <div className="md:col-span-8">
                      <h4 className="text-2xl md:text-3xl font-display tracking-wide text-ink mb-1">
                        {exp.role}
                      </h4>
                      <div className="text-ferrari-500 font-semibold uppercase text-sm tracking-wide mb-4">
                        {exp.company}
                      </div>
                      {summary && <p className="text-muted mb-4 max-w-2xl">{summary}</p>}

                      {bullets.length > 0 && (
                        <ul className="space-y-2 mb-5">
                          {bullets.map((b, i) => (
                            <li key={i} className="text-ink-soft flex items-start text-sm">
                              <div className="w-1 h-1 rounded-full bg-ferrari-500 mt-2 mr-3 flex-shrink-0" />
                              <span className="leading-relaxed">{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {exp.technologies.length > 0 && (
                        <p className="text-xs text-muted uppercase tracking-wide">
                          {exp.technologies.join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="md:col-span-4 md:text-right space-y-2">
                      <div className="flex items-center gap-2 text-muted md:justify-end">
                        <Calendar size={14} />
                        <span className="text-sm">{fmtRange(exp.startDate, exp.endDate, exp.current)}</span>
                      </div>
                      {exp.location && (
                        <div className="flex items-center gap-2 text-muted md:justify-end">
                          <MapPin size={14} />
                          <span className="text-sm">{exp.location}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </Reveal>
          </div>
        )}

        {data.education.length > 0 && (
          <div>
            <p className="text-[11px] uppercase tracking-widest text-muted mb-2">Education</p>
            <Reveal stagger={0.15} className="divide-y divide-line/10">
              {data.education.map((edu) => (
                <div key={edu.id} className="grid md:grid-cols-12 gap-6 py-8">
                  <div className="md:col-span-8">
                    <h4 className="text-xl font-bold text-ink mb-1 flex items-center gap-3 flex-wrap">
                      {edu.degree}
                      {edu.field ? ` · ${edu.field}` : ''}
                      {edu.current && (
                        <span className="px-2.5 py-0.5 bg-ferrari-500/15 text-ferrari-400 text-xs rounded-sm border border-ferrari-500/30 uppercase tracking-wide">
                          In Progress
                        </span>
                      )}
                      {!edu.current && edu.endDate && (
                        <span className="px-2.5 py-0.5 bg-emerald-500/15 text-emerald-400 text-xs rounded-sm border border-emerald-500/30 uppercase tracking-wide">
                          Completed
                        </span>
                      )}
                    </h4>
                    <div className="text-ferrari-500 font-semibold">{edu.institution}</div>
                    {edu.description && <p className="text-muted text-sm mt-1">{edu.description}</p>}
                  </div>
                  <div className="md:col-span-4 md:text-right">
                    <div className="flex items-center gap-2 text-muted md:justify-end">
                      <Calendar size={14} />
                      <span className="text-sm">{fmtRange(edu.startDate, edu.endDate, edu.current)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </Reveal>
          </div>
        )}
      </div>
    </section>
  );
};

export default Experience;
