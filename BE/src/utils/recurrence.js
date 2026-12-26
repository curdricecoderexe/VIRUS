"use strict";

/**
 * Minimal recurrence expander — no RRULE library. Supports
 * daily / weekly / monthly / yearly with an `interval`, an `until` date and/or
 * an occurrence `count`. `byWeekday` (multi-day weekly) is intentionally not
 * expanded here — it's reserved for the Google-import seam.
 *
 * Returns the concrete occurrences of `ev` that overlap [rangeStart, rangeEnd].
 */
const MAX_ITERATIONS = 2000;

function step(date, freq, k, interval) {
  const d = new Date(date);
  const amt = k * interval;
  if (freq === "daily") d.setDate(d.getDate() + amt);
  else if (freq === "weekly") d.setDate(d.getDate() + amt * 7);
  else if (freq === "monthly") d.setMonth(d.getMonth() + amt);
  else if (freq === "yearly") d.setFullYear(d.getFullYear() + amt);
  return d;
}

function expandOccurrences(ev, rangeStart, rangeEnd) {
  const start = new Date(ev.start);
  const durationMs = Math.max(0, new Date(ev.end) - start);
  const freq = ev.recurrence?.freq || "none";

  const mk = (occStart) => ({
    start: new Date(occStart),
    end: new Date(occStart.getTime() + durationMs),
  });

  if (freq === "none") {
    const occ = mk(start);
    return occ.end >= rangeStart && occ.start <= rangeEnd ? [occ] : [];
  }

  const interval = Math.max(1, ev.recurrence.interval || 1);
  const until = ev.recurrence.until ? new Date(ev.recurrence.until) : null;
  const count = ev.recurrence.count || null;
  const exset = new Set((ev.exdates || []).map((d) => new Date(d).getTime()));

  const out = [];
  let emitted = 0;
  for (let k = 0; k < MAX_ITERATIONS; k += 1) {
    const occStart = step(start, freq, k, interval);
    if (until && occStart > until) break;
    if (count && emitted >= count) break;
    emitted += 1;

    if (!exset.has(occStart.getTime())) {
      const occ = mk(occStart);
      if (occ.end >= rangeStart && occ.start <= rangeEnd) out.push(occ);
    }
    // Past the window and not bounded by a remaining count → nothing more to find.
    if (occStart > rangeEnd && !count) break;
  }
  return out;
}

module.exports = { expandOccurrences };
