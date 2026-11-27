/**
 * Blur through, the motion: the outgoing shot smears into a heavy blur and fades while the next resolves out of the
 * same blur. Pure (no Remotion, no React): blur-through.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Both sides are objects that keep moving through the transition: each has its own slow drift and push, so
 *   neither freezes while it blurs, and the two never move as one (different rates).
 * - `aSeconds` and `bSeconds` are on-screen lengths; the overlap starts at aSeconds - overlap after the cut. The
 *   drifts run on the shot clock (frame 0 = `lead`), so A is already drifting on its first frame.
 * - The blur is a function of the crossfade only: 0 outside the overlap, 20 px at its far end.
 */
import type { View } from '../audit';
import { ramp } from '../path';
import { EASE } from '../tokens';

export type Drift = { x: number; y: number; push: number };

export type BlurThroughMotion = {
  /** Seconds A and B are on screen; they overlap by `overlap`. */
  aSeconds: number;
  bSeconds: number;
  overlap: number;
  /** Each side's own motion per second: px, px and scale. */
  aDrift: Drift;
  bDrift: Drift;
  /** Blur at the far end of the crossfade, px. */
  blur: number;
  /** The shot's length on screen: aSeconds + bSeconds - overlap. */
  seconds: number;
  lead: number;
};

export const defaults: BlurThroughMotion = {
  aSeconds: 1.2,
  bSeconds: 1.4,
  overlap: 0.45,
  aDrift: { x: -14, y: -4, push: 0.03 },
  bDrift: { x: 10, y: -6, push: 0.02 },
  blur: 20,
  seconds: 2.15,
  lead: 1,
};

/** The crossfade (0 = all A, 1 = all B) at shot-clock `t`, eased in-out. */
export function crossAt(t: number, props: Partial<BlurThroughMotion> = {}): number {
  const p = { ...defaults, ...props };
  const t0 = p.lead + p.aSeconds - p.overlap;
  return EASE.inOut(ramp(t, t0, t0 + p.overlap));
}

export function view(t: number, props: Partial<BlurThroughMotion> = {}): View {
  const p = { ...defaults, ...props };
  const k = crossAt(t, p);
  const side = (id: string, d: Drift, opacity: number) => ({ id, x: d.x * t, y: d.y * t, scale: 1 + d.push * t, opacity });
  return { layers: [side('a', p.aDrift, 1 - k), side('b', p.bDrift, k)] };
}
