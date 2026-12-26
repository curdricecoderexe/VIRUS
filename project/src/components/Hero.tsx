import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, Download } from 'lucide-react';
import pic from '../images/img.png';
import { PortfolioData, assetUrl } from '../lib/api';
import { SplitHeading } from './fx/SplitHeading';
import { Magnetic } from './fx/Magnetic';
import { Parallax } from './fx/Parallax';

function yearsOfExperience(data: PortfolioData): number {
  const dates = data.experience.map((e) => e.startDate).filter(Boolean) as string[];
  if (!dates.length) return 1;
  const earliest = Math.min(...dates.map((d) => new Date(d).getTime()));
  return Math.max(1, Math.floor((Date.now() - earliest) / (365.25 * 24 * 3600 * 1000)));
}

const Hero: React.FC<{ data: PortfolioData }> = ({ data }) => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [currentText, setCurrentText] = useState('');
  const [textIndex, setTextIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);

  const texts = [data.headline, 'Full Stack Engineer', 'Problem Solver'].filter(Boolean);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => setMousePosition({ x: e.clientX, y: e.clientY });
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (charIndex < texts[textIndex].length) {
        setCurrentText((prev) => prev + texts[textIndex][charIndex]);
        setCharIndex((prev) => prev + 1);
      } else {
        setTimeout(() => {
          setCurrentText('');
          setCharIndex(0);
          setTextIndex((prev) => (prev + 1) % texts.length);
        }, 2000);
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [charIndex, textIndex, texts]);

  const stats = useMemo(() => {
    const techs = new Set<string>();
    data.skills.forEach((s) => techs.add(s.name));
    return [
      { value: `${yearsOfExperience(data)}+`, label: 'Years Experience' },
      { value: `${data.projects.length}`, label: 'Projects Shipped' },
      { value: `${data.achievements.length}`, label: 'Certifications' },
      { value: `${techs.size}+`, label: 'Technologies' },
    ];
  }, [data]);

  return (
    <section className="relative min-h-screen flex flex-col overflow-hidden">
      {/* Photo — full-bleed right half, blending into black on the left. Oversized + parallaxed
          so it drifts against the scroll without ever exposing an edge. */}
      <div className="absolute inset-y-0 right-0 w-full lg:w-1/2 overflow-hidden">
        {/* No top offset: the parallax drift here only ever moves the photo
            up (yPercent goes negative as scroll progresses), so the extra
            buffer height only needs to live below — pushing the box up at
            rest (a symmetric -top-[X%]/h-[100+2X%]) cropped the head off the
            top of the frame for no benefit. start/end are 'top top'/'bottom
            top' (not Parallax's default 'top bottom'/'bottom top') because
            the hero sits at the very top of the document — by the default,
            the drift's start point is already behind us at scrollY 0, so it
            begins partway shifted instead of at rest. */}
        <Parallax speed={0.15} start="top top" end="bottom top" className="absolute inset-x-0 top-0 h-[120%]">
          <img
            src={assetUrl(data.avatarUrl) || pic}
            alt={data.name}
            className="w-full h-full object-cover object-top opacity-30 lg:opacity-100 grayscale-[30%]"
          />
        </Parallax>
        <div className="absolute inset-0 bg-gradient-to-r from-page via-page/60 to-transparent lg:via-page/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-page via-transparent to-page/40" />
      </div>

      <div
        className="absolute inset-0 opacity-30 pointer-events-none hidden lg:block"
        style={{
          background: `radial-gradient(circle at ${mousePosition.x}px ${mousePosition.y}px, rgb(var(--accent-500) / 0.15) 0%, transparent 60%)`,
        }}
      />

      <div className="relative z-10 flex-1 flex flex-col justify-center pt-28 pb-10">
        <div className="container mx-auto px-6 md:px-10">
          <div className="max-w-2xl">
            {/* Compact stat row — like a driver's number board, without eating hero height */}
            <div className="flex flex-wrap gap-x-8 gap-y-3 mb-8">
              {stats.map((s) => (
                <div key={s.label} className="flex items-baseline gap-2">
                  <span className="font-display text-2xl sm:text-3xl text-ink leading-none">{s.value}</span>
                  <span className="text-[10px] uppercase tracking-widest text-muted">{s.label}</span>
                </div>
              ))}
            </div>

            <p className="text-ferrari-500 uppercase tracking-[0.3em] text-sm font-semibold mb-5">
              {data.location || 'Portfolio'}
            </p>

            <SplitHeading
              text={data.name.toUpperCase()}
              className="font-display text-6xl sm:text-7xl md:text-8xl text-ink leading-[0.92] mb-4"
            />

            <div className="h-10 mb-6 flex items-center">
              <p className="text-xl sm:text-2xl text-ink-soft uppercase tracking-wide">
                {currentText}
                <span className="inline-block w-0.5 h-6 bg-ferrari-500 ml-1 align-middle animate-blink" />
              </p>
            </div>

            <p className="text-muted text-base sm:text-lg leading-relaxed mb-10 max-w-lg">
              Passionate {data.headline.toLowerCase()} crafting beautiful, scalable, and
              high-performance web applications with modern technologies.
            </p>

            <div className="flex flex-wrap items-center gap-4 mb-4">
              <Magnetic>
                <a
                  href="#projects"
                  className="group inline-flex items-center gap-2 bg-ferrari-500 hover:bg-ferrari-600 text-invert-ink px-7 py-4 font-bold uppercase tracking-wide text-sm transition-colors"
                >
                  View Work
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </a>
              </Magnetic>
              <Magnetic>
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 border border-line/25 hover:border-ferrari-500 hover:text-ferrari-500 text-ink px-7 py-4 font-bold uppercase tracking-wide text-sm transition-colors"
                >
                  Get In Touch
                </a>
              </Magnetic>
            </div>

            {data.resumeUrl && (
              <a
                href={data.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-muted hover:text-ink text-sm uppercase tracking-wide transition-colors"
              >
                <Download size={14} />
                Download Resume
              </a>
            )}
          </div>
        </div>
      </div>

      <a
        href="#about"
        className="absolute bottom-6 md:bottom-10 right-6 md:right-10 z-10 p-3 rounded-full hover:bg-panel/10 transition-colors animate-bounce"
        aria-label="Scroll down"
      >
        <ChevronDown size={28} className="text-ferrari-500" />
      </a>
    </section>
  );
};

export default Hero;
