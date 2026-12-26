import React, { useLayoutEffect, useRef } from 'react';
import { gsap } from '../../lib/gsapSetup';

interface MagneticProps {
  children: React.ReactNode;
  className?: string;
  /** How far the element is allowed to drift toward the cursor, in px. */
  strength?: number;
}

/** Wraps any element and gives it a subtle magnetic pull toward the cursor. */
export const Magnetic: React.FC<MagneticProps> = ({ children, className, strength = 18 }) => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(pointer: coarse)').matches) return; // skip on touch devices

    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const relX = e.clientX - (rect.left + rect.width / 2);
      const relY = e.clientY - (rect.top + rect.height / 2);
      xTo((relX / rect.width) * strength * 2);
      yTo((relY / rect.height) * strength * 2);
    };
    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
    };
  }, [strength]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};
