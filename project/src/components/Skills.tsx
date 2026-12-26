import React from 'react';
import { PortfolioData } from '../lib/api';
import { Reveal } from './fx/Reveal';
import { SectionHeading } from './fx/SectionHeading';
import { Marquee } from './fx/Marquee';
import { iconForTech, colorForTech } from '../lib/techIcons';

const TechTile: React.FC<{ name: string }> = ({ name }) => {
  const Icon = iconForTech(name);
  const color = colorForTech(name);
  return (
    <div className="group flex flex-col items-center justify-center gap-3 aspect-square border border-line/10 hover:border-ferrari-600/40 hover:bg-panel/[0.03] hover:-translate-y-0.5 transition-all p-4 text-center">
      <Icon
        size={30}
        className={`shrink-0 transition-transform group-hover:scale-110 ${color ? '' : 'text-muted'}`}
        style={color ? { color } : undefined}
      />
      <span className="text-[11px] leading-tight text-ink-soft">{name}</span>
    </div>
  );
};

const Skills: React.FC<{ data: PortfolioData }> = ({ data }) => {
  const bars = data.skills.filter((s) => s.category !== 'Additional Technologies');
  const extras = data.skills.filter((s) => s.category === 'Additional Technologies');

  const categories = Array.from(new Set(bars.map((s) => s.category))).map((title) => ({
    title,
    skills: bars.filter((s) => s.category === title),
  }));

  return (
    <section id="skills" className="py-28 md:py-36 relative">
      <div className="container mx-auto px-6 md:px-10 relative z-10">
        <SectionHeading
          index="02"
          kicker="Capabilities"
          title="Skills & Expertise"
          description="The tech stack I build with, day to day."
        />

        <div className="space-y-12">
          {categories.map((category) => (
            <div key={category.title}>
              <h3 className="text-sm font-semibold mb-4 text-ferrari-500 uppercase tracking-widest">
                {category.title}
              </h3>
              <Reveal
                stagger={0.06}
                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
              >
                {category.skills.map((skill) => (
                  <TechTile key={skill.id} name={skill.name} />
                ))}
              </Reveal>
            </div>
          ))}
        </div>

        {extras.length > 0 && (
          <Reveal className="mt-16 pt-10 border-t border-line/10">
            <p className="text-[11px] uppercase tracking-widest text-muted mb-6">
              Also Working With
            </p>
            <Marquee speed={35}>
              {extras.map((tech) => {
                const Icon = iconForTech(tech.name);
                const color = colorForTech(tech.name);
                return (
                  <span
                    key={tech.id}
                    className="text-3xl md:text-4xl font-display tracking-wide text-muted-2 flex items-center gap-4"
                  >
                    <Icon size={26} style={color ? { color } : undefined} />
                    {tech.name}
                    <span className="text-ferrari-500 text-lg ml-6">&bull;</span>
                  </span>
                );
              })}
            </Marquee>
          </Reveal>
        )}
      </div>
    </section>
  );
};

export default Skills;
