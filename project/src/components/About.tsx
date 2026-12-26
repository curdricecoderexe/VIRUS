import React from 'react';
import { MapPin, Mail, Calendar, Briefcase } from 'lucide-react';
import { PortfolioData } from '../lib/api';
import { Reveal } from './fx/Reveal';
import { SectionHeading } from './fx/SectionHeading';

function yearsSince(dates: (string | undefined)[]): string {
  const valid = dates.filter(Boolean).map((d) => new Date(d as string).getTime());
  if (!valid.length) return '1+ Years';
  const earliest = Math.min(...valid);
  const years = (Date.now() - earliest) / (365.25 * 24 * 3600 * 1000);
  return years < 1 ? '<1 Year' : `${Math.floor(years)}+ Years`;
}

const About: React.FC<{ data: PortfolioData }> = ({ data }) => {
  const paragraphs = data.bio.split('\n\n').filter(Boolean);
  const experienceLabel = yearsSince(data.experience.map((e) => e.startDate));

  const facts = [
    { icon: Briefcase, label: 'Role', value: data.headline },
    data.location && { icon: MapPin, label: 'Location', value: data.location },
    data.email && { icon: Mail, label: 'Email', value: data.email },
    { icon: Calendar, label: 'Experience', value: experienceLabel },
  ].filter(Boolean) as { icon: typeof MapPin; label: string; value: string }[];

  return (
    <section id="about" className="py-28 md:py-36 relative">
      <div className="container mx-auto px-6 md:px-10 relative z-10">
        <SectionHeading index="01" kicker="Introduction" title="About Me" />

        <div className="grid lg:grid-cols-12 gap-12">
          <Reveal y={30} className="lg:col-span-7">
            {paragraphs.map((p, i) => (
              <p
                key={i}
                className={
                  i === 0
                    ? 'text-xl md:text-2xl text-ink-soft leading-relaxed font-light mb-6'
                    : 'text-muted leading-relaxed mb-4'
                }
              >
                {p}
              </p>
            ))}
          </Reveal>

          <Reveal y={30} delay={0.15} className="lg:col-span-5 lg:pl-8 lg:border-l border-line/10">
            <div className="space-y-0">
              {facts.map((fact, i) => (
                <div
                  key={fact.label}
                  className={`flex items-center gap-4 py-5 ${i > 0 ? 'border-t border-line/10' : ''}`}
                >
                  <fact.icon className="text-ferrari-500 flex-shrink-0" size={20} />
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-widest text-muted">{fact.label}</p>
                    <p className="font-medium text-ink truncate">{fact.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default About;
