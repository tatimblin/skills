/**
 * Depth of field (a level focus band with one rack), the motion. Pure (no Remotion, no React): depth-of-field.tsx
 * renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - The band's position runs on the shot clock `t` (seconds, frame 0 = `lead`). It holds, and racks at most once,
 *   for a payoff: the rack is the one eased move here (EASE.inOut), and never starts on the cut's frame.
 * - The band has no layers of its own: it is a focus point (`focus`, % of frame height) over your scene.
 */
import type { View } from '../audit';
import { lerp, ramp } from '../path';
import { EASE } from '../tokens';

export type FocusMotion = {
  /** Band centre before and after the rack, % of frame height. Equal = no rack. */
  fromAt: number;
  toAt: number;
  /** Shot-clock second the rack starts, and how long it takes (0.6-1 s). */
  rackAt: number;
  rack: number;
  seconds: number;
  lead: number;
};

export const defaults: FocusMotion = { fromAt: 42, toAt: 62, rackAt: 1.6, rack: 0.8, seconds: 2, lead: 1 };

/** The band centre at shot-clock `t`, as `focus` (% of frame height). */
export function view(t: number, props: Partial<FocusMotion> = {}): View {
  const p = { ...defaults, ...props };
  return { focus: lerp(EASE.inOut(ramp(t, p.rackAt, p.rackAt + p.rack)), p.fromAt, p.toAt), layers: [] };
}
