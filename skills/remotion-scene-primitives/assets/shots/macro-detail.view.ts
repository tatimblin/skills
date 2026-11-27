/**
 * Macro detail (one control at 3-4x, one state change), the motion. Pure (no Remotion, no React):
 * macro-detail.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - The shot clock `t` (seconds, frame 0 = `lead`) drives everything. The control is never parked: it pushes and
 *   drifts linearly the whole shot, already moving at the cut.
 * - The switch (`index`) is the beat, the one thing that may begin on screen: an ease-out over `slide` seconds at
 *   `switchAt`. It is state, not a layer.
 */
import type { View } from '../audit';
import { ramp } from '../path';
import { EASE } from '../tokens';

export type MacroMotion = {
  /** The option selected before and after the switch. */
  from: number;
  to: number;
  /** Shot-clock second of the switch, and its length (0.25 s). */
  switchAt: number;
  slide: number;
  /** Scale on the shot clock's 0 (3.2x native), and its growth per second (a slow push). */
  scale: number;
  push: number;
  /** The control's drift, px per second. */
  drift: [number, number];
  seconds: number;
  lead: number;
};

export const defaults: MacroMotion = { from: 0, to: 1, switchAt: 1.8, slide: 0.3, scale: 3.2, push: 0.02, drift: [-8, -3], seconds: 2, lead: 1 };

/** The control's push and drift (a layer), and where its indicator is (`index`, fractional while sliding). */
export function view(t: number, props: Partial<MacroMotion> = {}): View & { index: number } {
  const p = { ...defaults, ...props };
  const k = EASE.out(ramp(t, p.switchAt, p.switchAt + p.slide));
  return {
    index: p.from + (p.to - p.from) * k,
    layers: [{ id: 'control', x: p.drift[0] * t, y: p.drift[1] * t, scale: p.scale * (1 + p.push * t) }],
  };
}
