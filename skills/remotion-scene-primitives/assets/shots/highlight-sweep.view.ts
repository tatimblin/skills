/**
 * Highlight sweep, the motion: bars wipe in left to right behind marked runs, one after another. Pure (no Remotion,
 * no React): highlight-sweep.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Every time is on the shot clock `t` (seconds, frame 0 = `lead`): with the defaults the sweep is under way at the
 *   cut (one bar has landed, the next is wiping).
 * - Bars are reveals: `scale` is a bar's horizontal wipe (0-1, origin left, ease-out), once each, never back.
 */
import type { View } from '../audit';
import { ramp } from '../path';
import { EASE } from '../tokens';

export type SweepMotion = {
  /** How many marked runs (the component counts them). */
  count: number;
  /** Shot-clock seconds of the first bar, and between bars: 0.3 phrases, 0.7 diff lines, 0.05 selection rows. */
  start: number;
  stagger: number;
  /** Seconds a bar takes to wipe in. */
  wipe: number;
  seconds: number;
  lead: number;
};

export const defaults: SweepMotion = { count: 4, start: 0.5, stagger: 0.3, wipe: 0.3, seconds: 2, lead: 1 };

export function view(t: number, props: Partial<SweepMotion> = {}): View {
  const p = { ...defaults, ...props };
  return {
    layers: Array.from({ length: p.count }, (_, k) => {
      const s = p.start + k * p.stagger;
      return { id: `bar${k}`, x: 0, y: 0, scale: EASE.out(ramp(t, s, s + p.wipe)), kind: 'reveal' as const };
    }),
  };
}
