import React, { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { gsap } from '../../lib/gsapSetup';
import { PortfolioData, socialUrl } from '../../lib/api';

interface FullScreenNavProps {
  open: boolean;
  onClose: () => void;
  data: PortfolioData;
  navItems: { href: string; label: string }[];
  active: string;
}

export const FullScreenNav: React.FC<FullScreenNavProps> = ({
  open,
  onClose,
  data,
  navItems,
  active,
}) => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const linksRef = useRef<Array<HTMLAnchorElement | null>>([]);

  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (open) {
      document.body.style.overflow = 'hidden';
      gsap.to(overlay, { autoAlpha: 1, duration: reduced ? 0 : 0.4, ease: 'power2.out' });
      gsap.fromTo(
        linksRef.current,
        { autoAlpha: 0, y: reduced ? 0 : 30 },
        { autoAlpha: 1, y: 0, duration: reduced ? 0 : 0.5, stagger: reduced ? 0 : 0.06, delay: reduced ? 0 : 0.15, ease: 'power3.out' },
      );
    } else {
      document.body.style.overflow = '';
      gsap.to(overlay, { autoAlpha: 0, duration: reduced ? 0 : 0.3, ease: 'power2.in' });
    }
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const github = socialUrl(data.socials, 'GitHub');
  const linkedin = socialUrl(data.socials, 'LinkedIn');

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] bg-page flex flex-col items-center justify-center"
      style={{ opacity: 0, visibility: 'hidden' }}
    >
      <button
        onClick={onClose}
        aria-label="Close menu"
        className="absolute top-6 right-6 md:top-8 md:right-10 p-2 text-ink hover:text-ferrari-500 transition-colors"
      >
        <X size={30} />
      </button>

      <nav className="flex flex-col items-center gap-2">
        {navItems.map((item, i) => (
          <a
            key={item.href}
            href={item.href}
            onClick={onClose}
            ref={(el) => {
              linksRef.current[i] = el;
            }}
            className={`group flex items-center gap-4 py-2 font-display text-5xl sm:text-6xl md:text-7xl tracking-wide transition-colors ${
              active === item.href.slice(1) ? 'text-ferrari-500' : 'text-ink hover:text-ferrari-500'
            }`}
          >
            <span className="text-xl sm:text-2xl text-ferrari-500/60 group-hover:text-ferrari-500">
              {String(i + 1).padStart(2, '0')}
            </span>
            {item.label}
          </a>
        ))}
      </nav>

      <div className="absolute bottom-8 md:bottom-10 flex flex-col items-center gap-3">
        {data.email && (
          <a href={`mailto:${data.email}`} className="text-muted hover:text-ferrari-500 text-sm transition-colors">
            {data.email}
          </a>
        )}
        <div className="flex gap-6 text-sm uppercase tracking-widest text-muted">
          {github && (
            <a href={github} target="_blank" rel="noopener noreferrer" className="hover:text-ferrari-500 transition-colors">
              GitHub
            </a>
          )}
          {linkedin && (
            <a href={linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-ferrari-500 transition-colors">
              LinkedIn
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
