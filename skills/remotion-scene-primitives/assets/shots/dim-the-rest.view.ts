/**
 * Dim the rest, the motion: each layer arrives (opacity and an 8 px rise) and drops to a quarter when the next one
 * arrives. Pure (no Remotion, no React): dim-the-rest.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Every time is on the shot clock `t` (seconds, frame 0 = `lead`): with the defaults the first layer is still
 *   rising at the cut and the second arrives a second in.
 * - Layers are reveals: one rise each, ease-out, never a second move; the dim is opacity (and blur) only.
 */
import type { View } from '../audit';
import { ramp } from '../path';
import { EASE } from '../tokens';

export type DimMotion = {
  /** When each layer arrives, shot-clock seconds. */
  ats: number[];
  /** The opacity old layers drop to (0.2-0.35), the rise, and the entry and dim durations, s. */
  dimTo: number;
  rise: number;
  entry: number;
  dim: number;
  seconds: number;
  lead: number;
};

export const defaults: DimMotion = { ats: [0.8, 2.0], dimTo: 0.28, rise: 8, entry: 0.4, dim: 0.3, seconds: 2.5, lead: 1 };

/** Layer i's dim (0-1) at `t`: how far it has dropped under the next one. */
export function dimAt(t: number, i: number, props: Partial<DimMotion> = {}): number {
  const p = { ...defaults, ...props };
  const next = p.ats[i + 1];
  return next === undefined ? 0 : EASE.out(ramp(t, next, next + p.dim));
}

export function view(t: number, props: Partial<DimMotion> = {}): View {
  const p = { ...defaults, ...props };
  return {
    layers: p.ats.map((at, i) => {
      const k = EASE.out(ramp(t, at, at + p.entry));
      return { id: `layer${i}`, x: 0, y: (1 - k) * p.rise, opacity: k * (1 - (1 - p.dimTo) * dimAt(t, i, p)), kind: 'reveal' as const };
    }),
  };
}
