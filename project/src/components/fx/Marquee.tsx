import React, { useLayoutEffect, useRef } from 'react';
import { gsap } from '../../lib/gsapSetup';

/** Infinite horizontal ticker — duplicates its children once to loop seamlessly. */
export const Marquee: React.FC<{ children: React.ReactNode; speed?: number }> = ({
  children,
  speed = 40,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const width = track.scrollWidth / 2;
      gsap.fromTo(
        track,
        { x: 0 },
        { x: -width, duration: width / speed, ease: 'none', repeat: -1 },
      );
    });
    return () => ctx.revert();
  }, [speed]);

  const duplicate = React.Children.map(children, (child, i) =>
    React.isValidElement(child) ? React.cloneElement(child, { key: `dup-${i}` }) : child,
  );

  return (
    <div className="overflow-hidden w-full [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
      <div ref={trackRef} className="flex w-max gap-10 whitespace-nowrap">
        {children}
        {duplicate}
      </div>
    </div>
  );
};
