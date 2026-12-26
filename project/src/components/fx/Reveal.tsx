import React, { useLayoutEffect, useRef } from 'react';
import { gsap } from '../../lib/gsapSetup';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  y?: number;
  delay?: number;
  duration?: number;
  /** When set, animates each direct child individually with this stagger (seconds). */
  stagger?: number;
  start?: string;
}

/** Scroll-triggered fade/slide-up reveal — the workhorse entrance animation for every section. */
export const Reveal: React.FC<RevealProps> = ({
  children,
  className,
  y = 40,
  delay = 0,
  duration = 0.9,
  stagger,
  start = 'top 85%',
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const targets: gsap.TweenTarget = stagger ? Array.from(el.children) : el;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(targets, { autoAlpha: 1, y: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        { autoAlpha: 0, y },
        {
          autoAlpha: 1,
          y: 0,
          duration,
          delay,
          ease: 'power3.out',
          stagger: stagger || 0,
          scrollTrigger: {
            trigger: el,
            start,
            toggleActions: 'play none none reverse',
          },
        },
      );
    }, el);

    return () => ctx.revert();
  }, [y, delay, duration, stagger, start]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};
