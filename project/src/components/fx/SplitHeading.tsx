import React, { useLayoutEffect, useRef } from 'react';
import { gsap } from '../../lib/gsapSetup';

interface SplitHeadingProps {
  text: string;
  className?: string;
  delay?: number;
}

/** Per-letter animated reveal for the hero title — plays once on mount. */
export const SplitHeading: React.FC<SplitHeadingProps> = ({ text, className, delay = 0 }) => {
  const ref = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(el.querySelectorAll('.split-char'), { autoAlpha: 1, y: 0, rotateX: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll('.split-char'),
        { autoAlpha: 0, y: 50, rotateX: -70 },
        {
          autoAlpha: 1,
          y: 0,
          rotateX: 0,
          duration: 0.8,
          delay,
          ease: 'back.out(1.6)',
          stagger: 0.035,
        },
      );
    }, el);
    return () => ctx.revert();
  }, [text, delay]);

  return (
    <h1 ref={ref} className={className} style={{ perspective: 600 }}>
      {text.split('').map((ch, i) => (
        <span
          key={i}
          className="split-char inline-block"
          style={ch === ' ' ? { whiteSpace: 'pre' } : undefined}
        >
          {ch}
        </span>
      ))}
    </h1>
  );
};
