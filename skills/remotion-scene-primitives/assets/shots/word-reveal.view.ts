/**
 * Word reveal, the motion: words brighten in place ('dim') or rise out of a blur ('rise'), one by one. Pure (no
 * Remotion, no React): word-reveal.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Every time is on the shot clock `t` (seconds, frame 0 = `lead`): word i starts at `start + i * stagger`; with
 *   the defaults the line is already part-way through at the cut.
 * - Words are reveals: each arrives once. 'rise' uses a critically damped spring (damping 20), so no word dips
 *   back down after it lands.
 */
import type { View } from '../audit';
import { ramp, springAt } from '../path';
import { EASE } from '../tokens';

export type WordMotion = {
  /** How many words (the component splits its text). */
  count: number;
  start: number;
  stagger: number;
  variant: 'dim' | 'rise';
  seconds: number;
  lead: number;
};

export const defaults: WordMotion = { count: 9, start: 0.5, stagger: 0.12, variant: 'dim', seconds: 1.5, lead: 1 };

/** Each word's arrival as a reveal: 'dim' changes only opacity (0.25 → 1); 'rise' lifts 60 px, scales and fades. */
export function view(t: number, props: Partial<WordMotion> = {}): View {
  const p = { ...defaults, ...props };
  return {
    layers: Array.from({ length: p.count }, (_, i) => {
      const s0 = p.start + i * p.stagger;
      if (p.variant === 'dim') return { id: `w${i}`, x: 0, y: 0, opacity: 0.25 + 0.75 * EASE.out(ramp(t, s0, s0 + 0.25)), kind: 'reveal' as const };
      const k = Math.min(1, springAt(t, s0, { damping: 20 }));
      return { id: `w${i}`, x: 0, y: (1 - k) * 60, scale: 0.9 + 0.1 * k, opacity: k, kind: 'reveal' as const };
    }),
  };
}
