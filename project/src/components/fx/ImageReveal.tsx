import React, { useLayoutEffect, useRef } from 'react';
import { gsap } from '../../lib/gsapSetup';

interface ImageRevealProps {
  children: React.ReactNode;
  className?: string;
  /** Panel color that wipes away to reveal the content underneath. */
  coverClassName?: string;
  /** Use instead of coverClassName for a runtime/data-driven color (e.g. a project's own accent). */
  coverStyle?: React.CSSProperties;
  delay?: number;
}

/**
 * Curtain-wipe reveal: a solid panel covers the content, then slides away on
 * scroll while the content settles in from a slight zoom — the "product shot"
 * reveal used across minimal/editorial portfolio and e-commerce sites, in
 * place of a plain fade-in.
 */
export const ImageReveal: React.FC<ImageRevealProps> = ({
  children,
  className,
  coverClassName = 'bg-ferrari-500',
  coverStyle,
  delay = 0,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const cover = coverRef.current;
    const content = contentRef.current;
    if (!wrap || !cover || !content) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(cover, { scaleX: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: wrap, start: 'top 82%' },
        delay,
      });
      tl.set(cover, { transformOrigin: 'left' })
        .to(cover, { scaleX: 0, duration: 0.9, ease: 'power3.inOut' })
        .from(content, { scale: 1.15, duration: 1.1, ease: 'power3.out' }, 0);
    }, wrap);

    return () => ctx.revert();
  }, [delay]);

  return (
    <div ref={wrapRef} className={`relative overflow-hidden ${className || ''}`}>
      <div ref={contentRef} className="w-full h-full">
        {children}
      </div>
      <div
        ref={coverRef}
        className={`absolute inset-0 ${coverStyle ? '' : coverClassName}`}
        style={coverStyle}
      />
    </div>
  );
};
