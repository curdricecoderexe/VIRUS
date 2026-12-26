import React, { useEffect, useRef, useState } from 'react';
import { PortfolioData } from '../lib/api';
import { Reveal } from './fx/Reveal';
import { SectionHeading } from './fx/SectionHeading';

const PERIOD_LABEL: Record<string, string> = {
  day: 'Today',
  week: 'This week',
  month: 'This month',
  year: 'This year',
};

function fmt(key: string, v: number): string {
  if (key === 'studyMinutes') return v >= 60 ? `${Math.round(v / 60)}h` : `${Math.round(v)}m`;
  return Math.round(v).toLocaleString('en-IN');
}

/** Counts up from the previous value whenever `value` changes and is on screen. */
const Count: React.FC<{ value: number; metric: string }> = ({ value, metric }) => {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setShown(value);
      return;
    }
    let raf = 0;
    const run = () => {
      const start = performance.now();
      const a = from.current;
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / 900);
        const e = 1 - Math.pow(1 - p, 3);
        setShown(a + (value - a) * e);
        if (p < 1) raf = requestAnimationFrame(tick);
        else from.current = value;
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        run();
        io.disconnect();
      }
    });
    if (ref.current) io.observe(ref.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);
  return <span ref={ref}>{fmt(metric, shown)}</span>;
};

const ActivityRecap: React.FC<{ data: PortfolioData }> = ({ data }) => {
  const recap = data.recap;
  const [period, setPeriod] = useState(recap?.periods[0] ?? 'week');
  if (!recap || !recap.metrics.length || !recap.periods.length) return null;
  const active = recap.periods.includes(period) ? period : recap.periods[0];
  const values = recap.values[active] || {};
  // Scale each bar against that metric's biggest shown period — never across units.
  const maxOf = (k: string) => Math.max(1, ...recap.periods.map((p) => recap.values[p]?.[k] || 0));

  return (
    <section id="activity" className="relative py-28 md:py-36">
      <div className="container mx-auto px-6 md:px-10 relative z-10">
        <SectionHeading
          index="06"
          kicker="Activity"
          title={recap.title || "What I've been up to"}
          description={recap.subtitle || 'Live numbers from the tracker I built and use every day.'}
        />

        {recap.periods.length > 1 && (
          <div role="tablist" aria-label="Period" className="mb-10 flex flex-wrap gap-2">
            {recap.periods.map((p) => (
              <button
                key={p}
                role="tab"
                aria-selected={p === active}
                onClick={() => setPeriod(p)}
                className={`px-4 py-2 rounded-sm text-xs font-semibold uppercase tracking-[0.2em] transition-colors ${
                  p === active
                    ? 'bg-ferrari-500 text-invert-ink'
                    : 'border border-line/15 text-muted hover:text-ink hover:border-ferrari-600/50'
                }`}
              >
                {PERIOD_LABEL[p]}
              </button>
            ))}
          </div>
        )}

        {recap.style === 'bars' ? (
          <Reveal stagger={0.06} className="space-y-6 max-w-3xl">
            {recap.metrics.map((m) => {
              const v = values[m.key] || 0;
              return (
                <div key={m.key}>
                  <div className="flex items-baseline justify-between mb-2">
                    <span className="text-sm uppercase tracking-[0.18em] text-muted">{m.label}</span>
                    <span className="font-display text-3xl text-ink tabular-nums">
                      <Count value={v} metric={m.key} />
                    </span>
                  </div>
                  <div className="h-1.5 bg-panel/10 overflow-hidden">
                    <div
                      className="h-full bg-ferrari-500 transition-[width] duration-1000 ease-out"
                      style={{ width: `${(v / maxOf(m.key)) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </Reveal>
        ) : recap.style === 'minimal' ? (
          <Reveal className="max-w-4xl">
            <p className="font-display text-3xl md:text-5xl leading-tight text-ink/90">
              {recap.metrics.map((m, i) => (
                <span key={m.key}>
                  <span className="text-ferrari-500 tabular-nums">
                    <Count value={values[m.key] || 0} metric={m.key} />
                  </span>{' '}
                  <span className="text-ink/70">{m.label.toLowerCase()}</span>
                  {i < recap.metrics.length - 1 ? <span className="text-muted"> · </span> : '.'}
                </span>
              ))}
            </p>
          </Reveal>
        ) : (
          <Reveal stagger={0.08} className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {recap.metrics.map((m, i) => (
              <div
                key={m.key}
                className="group relative border border-line/10 hover:border-ferrari-600/50 transition-colors duration-300 p-6 md:p-8"
              >
                <span className="absolute top-3 right-4 font-display text-ferrari-500/50 text-sm">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <p className="font-display text-5xl md:text-6xl text-ink tabular-nums leading-none">
                  <Count value={values[m.key] || 0} metric={m.key} />
                </p>
                <p className="mt-4 text-xs uppercase tracking-[0.2em] text-muted">{m.label}</p>
                <span className="absolute bottom-0 left-0 h-px w-0 bg-ferrari-500 transition-all duration-500 group-hover:w-full" />
              </div>
            ))}
          </Reveal>
        )}

        <p className="mt-10 text-xs text-muted">
          Updated {new Date(recap.updatedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} · tracked with PersonalOS
        </p>
      </div>
    </section>
  );
};

export default ActivityRecap;
