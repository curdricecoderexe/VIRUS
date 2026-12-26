import React, { useLayoutEffect, useRef } from 'react';
import { gsap } from '../../lib/gsapSetup';

export interface ManifestoWord {
  text: string;
  accent?: boolean;
}

/** Turns `"plain **accent phrase** plain"` into a ManifestoWord[] for <PinnedMorph words=…>. */
export function parseManifesto(text: string): ManifestoWord[] {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .flatMap((token) => {
      const accent = token.startsWith('**') && token.endsWith('**');
      const clean = accent ? token.slice(2, -2) : token;
      return clean
        .split(' ')
        .filter(Boolean)
        .map((w) => ({ text: w, accent }));
    });
}

interface PinnedMorphProps {
  image: string;
  alt: string;
  kicker?: string;
  /** The pull-quote, as words — accent words light up in the brand red. */
  words: ManifestoWord[];
}

/**
 * Scroll-scrubbed sequence: a manifesto pull-quote lights up word by word
 * while a circular-cropped photo morphs into a full rounded panel — the
 * "advanced scroll interaction + bold statement" pattern from
 * nickho-motorsports.nl and minimal-goods.webflow.io. Deliberately inverted
 * against the page theme (see --invert-bg/--invert-ink) so it reads as a
 * beat, not just another section.
 *
 * No `pin` — every pinned version of this component (this one included, at
 * one point) has come back with a scroll jump/glitch around the pin's
 * engage or release point, since it depends on GSAP swapping the section
 * for a pin-spacer and back at exactly the right scroll offset. Instead the
 * scrub spans from the section's top entering at the bottom of the
 * viewport ('top bottom') to its top reaching just under the fixed header
 * ('top top+=88') — that's a full viewport-height's worth of scroll, which
 * comfortably covers a 30-word reveal, and by the time the section's top
 * hits the header it has scrolled fully into view, so the reveal is done
 * while it's still all on screen rather than needing to be held in place.
 * Nothing to pin/unpin means nothing to glitch at a boundary.
 */
export const PinnedMorph: React.FC<PinnedMorphProps> = ({ image, alt, kicker, words }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const imgWrapRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const imgWrap = imgWrapRef.current;
    if (!section || !imgWrap) return;
    const wordEls = wordRefs.current.filter(Boolean) as HTMLSpanElement[];

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(imgWrap, { clipPath: 'inset(0% round 20px)' });
      gsap.set(wordEls, { opacity: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set(imgWrap, { clipPath: 'inset(38% round 999px)', scale: 0.65 });
      gsap.set(wordEls, { opacity: 0.15 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top bottom',
          end: 'top top+=88',
          scrub: true,
        },
      });

      tl.to(imgWrap, { clipPath: 'inset(0% round 20px)', scale: 1, duration: wordEls.length, ease: 'none' }, 0);
      wordEls.forEach((el, i) => {
        tl.to(el, { opacity: 1, duration: 1, ease: 'none' }, i);
      });
    }, section);

    return () => ctx.revert();
  }, [words]);

  return (
    <section ref={sectionRef} className="relative py-28 md:py-36 bg-invert-bg">
      <div className="container mx-auto px-6 md:px-10">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-7">
            {/* This section's own background is always the opposite of the page
                theme (see bg-invert-bg), so the site's black/white accent would
                have the wrong polarity here — it'd match this section's own
                background and disappear. A fixed mid-gray reads against both. */}
            {kicker && (
              <p className="text-gray-400 uppercase tracking-[0.3em] text-sm font-semibold mb-6">
                {kicker}
              </p>
            )}
            <p className="font-display text-3xl sm:text-4xl md:text-5xl leading-[1.15] tracking-wide">
              {words.map((w, i) => (
                <span
                  key={i}
                  ref={(el) => {
                    wordRefs.current[i] = el;
                  }}
                  // transition-none: the global `* { transition: ... opacity,
                  // transform ... }` rule (index.css) would otherwise layer a
                  // 300ms CSS ease on top of GSAP's own per-frame scrub value,
                  // so the word/image reveal visibly lags behind the actual
                  // scroll position instead of tracking it exactly.
                  className={`transition-none ${w.accent ? 'text-gray-400' : 'text-invert-ink'}`}
                >
                  {w.text}{' '}
                </span>
              ))}
            </p>
          </div>

          <div className="lg:col-span-5">
            <div
              ref={imgWrapRef}
              className="relative aspect-square overflow-hidden mx-auto w-full max-w-sm transition-none"
              style={{ clipPath: 'inset(38% round 999px)' }}
            >
              <img src={image} alt={alt} className="w-full h-full object-cover grayscale" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
