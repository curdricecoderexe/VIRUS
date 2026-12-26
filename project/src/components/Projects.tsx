import React, { useMemo, useState } from 'react';
import { ExternalLink, Github, Calendar, Info, ArrowUpRight } from 'lucide-react';
import { PortfolioData, assetUrl, parseProjectExtra } from '../lib/api';
import { Reveal } from './fx/Reveal';
import { SectionHeading } from './fx/SectionHeading';
import { Parallax } from './fx/Parallax';
import { ImageReveal } from './fx/ImageReveal';

const STATUS_LABEL: Record<string, string> = {
  COMPLETED: 'Completed',
  ACTIVE: 'In Progress',
  PLANNED: 'Planned',
  ON_HOLD: 'On Hold',
  ARCHIVED: 'Archived',
};

const Projects: React.FC<{ data: PortfolioData }> = ({ data }) => {
  const projects = useMemo(
    () => data.projects.map((p) => ({ ...p, extra: parseProjectExtra(p.notes) })),
    [data.projects],
  );
  const categories = useMemo(() => {
    const set = new Set(projects.map((p) => p.extra.category).filter(Boolean) as string[]);
    return ['All', ...Array.from(set)];
  }, [projects]);
  const [filter, setFilter] = useState('All');

  if (!projects.length) return null;

  const filtered = filter === 'All' ? projects : projects.filter((p) => p.extra.category === filter);

  return (
    <section id="projects" className="py-28 md:py-36 relative overflow-hidden">
      <div className="container mx-auto px-6 md:px-10 relative z-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            index="05"
            kicker="Selected Work"
            title="Projects"
            description="Full-stack applications I've built — ranging from vehicle rentals and startup management tools to real-time chat platforms."
          />
          {categories.length > 2 && (
            <div className="flex gap-6 mb-20">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilter(cat)}
                  className={`text-sm uppercase tracking-widest pb-1 border-b-2 transition-colors ${
                    filter === cat
                      ? 'border-ferrari-500 text-ink'
                      : 'border-transparent text-muted hover:text-ink'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-24 md:space-y-32">
          {filtered.map((project, index) => {
            const flip = index % 2 === 1;
            const liveUrls =
              project.extra.liveUrls ||
              (project.deployUrl ? [{ label: 'Live Demo', url: project.deployUrl }] : []);

            return (
              <Reveal key={project.id} y={50}>
                <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-center">
                  <div
                    className={`lg:col-span-6 ${flip ? 'lg:order-2' : 'lg:order-1'}`}
                    style={{
                      background: `linear-gradient(135deg, ${project.color}22, transparent 70%)`,
                    }}
                  >
                    <ImageReveal
                      className="aspect-[4/3] border border-line/10 group"
                      coverStyle={{ background: project.color }}
                      delay={index * 0.08}
                    >
                      <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                        {project.images?.[0] ? (
                          // First uploaded image is the cover; numbered outline is the fallback.
                          <img
                            src={assetUrl(project.images[0])}
                            alt={project.name}
                            loading="lazy"
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <Parallax speed={0.2} className="absolute inset-0 flex items-center justify-center">
                            <span
                              className="font-display text-[10rem] md:text-[13rem] leading-none select-none"
                              style={{ WebkitTextStroke: `1px ${project.color}55`, color: 'transparent' }}
                            >
                              {String(index + 1).padStart(2, '0')}
                            </span>
                          </Parallax>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-page/70 via-transparent to-transparent" />
                        <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between">
                          <span
                            className="text-xs uppercase tracking-widest px-3 py-1 border"
                            style={{ borderColor: `${project.color}55`, color: project.color }}
                          >
                            {STATUS_LABEL[project.status] || project.status}
                          </span>
                          {liveUrls[0] && (
                            <a
                              href={liveUrls[0].url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-11 h-11 flex items-center justify-center border border-line/20 text-ink hover:bg-white hover:text-black transition-colors"
                              aria-label="Open live demo"
                            >
                              <ArrowUpRight size={18} />
                            </a>
                          )}
                        </div>
                      </div>
                    </ImageReveal>
                  </div>

                  <div className={`lg:col-span-6 ${flip ? 'lg:order-1' : 'lg:order-2'}`}>
                    <div className="flex items-center gap-3 mb-4 text-xs uppercase tracking-widest text-muted">
                      <span className="font-display text-ferrari-500 text-base">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {project.extra.category && <span>{project.extra.category}</span>}
                      {project.extra.duration && (
                        <span className="flex items-center gap-1.5">
                          <Calendar size={12} />
                          {project.extra.duration}
                        </span>
                      )}
                    </div>

                    <h3 className="text-3xl md:text-4xl font-display tracking-wide text-ink mb-4">
                      {project.name}
                    </h3>

                    <p className="text-muted leading-relaxed mb-6">{project.description}</p>

                    <p className="text-xs uppercase tracking-wide text-muted mb-6">
                      {project.technologies.join(' · ')}
                    </p>

                    {(project.extra.highlights?.length ?? 0) > 0 && (
                      <ul className="space-y-2 mb-6">
                        {project.extra.highlights!.slice(0, 4).map((h, i) => (
                          <li key={i} className="flex items-start text-sm text-ink-soft">
                            <div className="w-1 h-1 rounded-full bg-ferrari-500 mt-2 mr-3 flex-shrink-0" />
                            {h}
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="flex flex-wrap gap-x-8 gap-y-3 mb-4">
                      {liveUrls.map((link, idx) => (
                        <a
                          key={idx}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group inline-flex items-center gap-1.5 text-ink text-sm font-semibold uppercase tracking-wide border-b border-transparent hover:border-ferrari-500 transition-colors"
                        >
                          <ExternalLink size={14} />
                          {link.label}
                        </a>
                      ))}
                      {(project.extra.githubFeUrl || project.repoUrl) && (
                        <a
                          href={project.extra.githubFeUrl || project.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-muted hover:text-ink text-sm uppercase tracking-wide border-b border-transparent hover:border-line/40 transition-colors"
                        >
                          <Github size={14} />
                          {project.extra.githubBeUrl ? 'Frontend' : 'Source'}
                        </a>
                      )}
                      {project.extra.githubBeUrl && (
                        <a
                          href={project.extra.githubBeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-muted hover:text-ink text-sm uppercase tracking-wide border-b border-transparent hover:border-line/40 transition-colors"
                        >
                          <Github size={14} />
                          Backend
                        </a>
                      )}
                    </div>

                    {project.extra.credentialsNote && (
                      <div className="flex items-start gap-2.5 text-xs text-muted border-l-2 border-line/10 pl-3">
                        <Info size={14} className="flex-shrink-0 mt-0.5" />
                        <span>{project.extra.credentialsNote}</span>
                      </div>
                    )}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-20 text-muted text-xl">
            No projects match this filter yet.
          </div>
        )}
      </div>
    </section>
  );
};

export default Projects;
