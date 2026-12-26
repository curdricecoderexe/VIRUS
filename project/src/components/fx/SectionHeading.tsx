import React from 'react';
import { Reveal } from './Reveal';

interface SectionHeadingProps {
  index: string; // '01', '02', ...
  kicker: string;
  title: string;
  align?: 'left' | 'center';
  description?: string;
}

/** Editorial section header: index number + kicker + large display title. */
export const SectionHeading: React.FC<SectionHeadingProps> = ({
  index,
  kicker,
  title,
  align = 'left',
  description,
}) => {
  const isCenter = align === 'center';
  return (
    <Reveal className={`mb-16 md:mb-20 ${isCenter ? 'text-center' : ''}`}>
      <div className={`flex items-baseline gap-4 mb-3 ${isCenter ? 'justify-center' : ''}`}>
        <span className="font-display text-ferrari-500 text-2xl tracking-wide">{index}</span>
        <span className="h-px w-10 bg-panel/20" />
        <span className="text-xs uppercase tracking-[0.3em] text-muted">{kicker}</span>
      </div>
      <h2 className="section-heading text-5xl sm:text-6xl md:text-7xl text-ink leading-[0.95]">
        {title}
      </h2>
      {description && (
        <p className={`mt-5 text-muted max-w-xl ${isCenter ? 'mx-auto' : ''}`}>{description}</p>
      )}
    </Reveal>
  );
};
