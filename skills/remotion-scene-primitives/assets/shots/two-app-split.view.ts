/**
 * Two-app split, the motion: a hard vertical seam, the partner's light card on the left and yours on the dark
 * right; emphasis swings between them every `every` seconds until they sync and both stay lit. Each card drifts on
 * its own. Pure (no Remotion, no React): two-app-split.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Both cards are objects with their own slow drift (different rates), so neither is parked while the emphasis
 *   swings, and they never move as one.
 * - The swing and the sync run on the shot clock (seconds, frame 0 = `lead`): the swing is mid-way at the cut.
 */
import type { View } from '../audit';
import { ramp } from '../path';
import { EASE } from '../tokens';

export type SplitMotion = {
  /** Seconds per emphasis swing. */
  every: number;
  /** Shot-clock seconds the two sync (both lit from then on), and how long the sync takes. */
  syncAt: number;
  syncFor: number;
  /** Opacity of the card out of emphasis. */
  dim: number;
  /** Each card's drift, px per second (x, y). */
  leftDrift: [number, number];
  rightDrift: [number, number];
  seconds: number;
  lead: number;
};

export const defaults: SplitMotion = { every: 1, syncAt: 5, syncFor: 0.3, dim: 0.2, leftDrift: [0, -8], rightDrift: [0, -5], seconds: 5, lead: 1 };

/** 0 = left bright, 1 = right bright, and the sync (0-1), at shot-clock `t`. */
export function swingAt(t: number, props: Partial<SplitMotion> = {}): { swing: number; sync: number } {
  const p = { ...defaults, ...props };
  const phase = (t / p.every) % 2;
  return { swing: EASE.inOut(phase < 1 ? phase : 2 - phase), sync: ramp(t, p.syncAt, p.syncAt + p.syncFor) };
}

export function view(t: number, props: Partial<SplitMotion> = {}): View {
  const p = { ...defaults, ...props };
  const { swing, sync } = swingAt(t, p);
  const lit = (b: number) => p.dim + (1 - p.dim) * Math.max(b, sync);
  return {
    layers: [
      { id: 'left', x: p.leftDrift[0] * t, y: p.leftDrift[1] * t, opacity: lit(1 - swing) },
      { id: 'right', x: p.rightDrift[0] * t, y: p.rightDrift[1] * t, opacity: lit(swing) },
    ],
  };
}
