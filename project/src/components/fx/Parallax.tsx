import React, { useLayoutEffect, useRef } from 'react';
import { gsap } from '../../lib/gsapSetup';

interface ParallaxProps {
  children: React.ReactNode;
  className?: string;
  /** Fraction of the element's own scroll distance it drifts by. Positive = trails scroll (moves up as page scrolls down). */
  speed?: number;
  /**
   * ScrollTrigger start/end, default 'top bottom' / 'bottom top' — the
   * element drifts across its full transit through the viewport, which
   * assumes it starts off-screen below. An element that's already in view
   * at page load (e.g. the hero photo, which sits at the very top of the
   * document) has already passed that "top bottom" point before any scroll
   * happens, so the drift starts partway in and crops whatever the offset
   * shifted away — pass 'top top' / 'bottom top' for that case so progress
   * is exactly 0 at scrollY 0.
   */
  start?: string;
  end?: string;
}

/** Scroll-scrubbed parallax drift — ties an element's vertical position to scroll progress through its own bounds. */
export const Parallax: React.FC<ParallaxProps> = ({
  children,
  className,
  speed = 0.2,
  start = 'top bottom',
  end = 'bottom top',
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.to(el, {
        yPercent: -speed * 100,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start,
          end,
          scrub: 0.5,
        },
      });
    });
    return () => ctx.revert();
  }, [speed, start, end]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};
