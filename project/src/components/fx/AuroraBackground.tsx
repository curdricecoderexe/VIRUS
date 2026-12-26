import React, { useLayoutEffect, useRef } from 'react';
import { gsap } from '../../lib/gsapSetup';

const BLOBS = [
  { color: 'rgba(255,255,255,0.14)', size: 520, top: '0%', left: '5%' },
  { color: 'rgba(255,255,255,0.10)', size: 620, top: '35%', left: '55%' },
  { color: 'rgba(255,255,255,0.08)', size: 460, top: '68%', left: '15%' },
  { color: 'rgba(255,255,255,0.05)', size: 420, top: '10%', left: '70%' },
];

/** Fixed, slowly-drifting gradient blobs behind the whole page — the "alive" backdrop. */
export const AuroraBackground: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const blobs = Array.from(el.querySelectorAll<HTMLElement>('.aurora-blob'));

    const ctx = gsap.context(() => {
      blobs.forEach((blob, i) => {
        gsap.to(blob, {
          x: 'random(-140, 140)',
          y: 'random(-110, 110)',
          duration: 16 + i * 5,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className="fixed inset-0 overflow-hidden pointer-events-none" style={{ zIndex: -1 }}>
      {BLOBS.map((b, i) => (
        <div
          key={i}
          className="aurora-blob absolute rounded-full blur-3xl"
          style={{ background: b.color, width: b.size, height: b.size, top: b.top, left: b.left }}
        />
      ))}
      <div className="absolute inset-0 bg-page/55" />
    </div>
  );
};
