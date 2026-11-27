/**
 * Camera orbit, the motion. Pure (no Remotion, no React): camera-orbit.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - The shot clock `t` (seconds, frame 0 = `lead`) drives every angle: each range runs from its first value at
 *   t = 0 to its second on the last frame (t = seconds + lead), so the orbit is mid-turn at the cut.
 * - Linear and unclamped: full speed on the first and the last frame; one direction per field, never out and back.
 */
import type { View } from '../audit';
import { lerp } from '../path';

export type Range = [number, number];

export type OrbitMotion = {
  /** Plane points (px) the camera looks at, at t = 0 and on the last frame. */
  look: [[number, number], [number, number]];
  yaw: Range;
  tilt: Range;
  turn: Range;
  zoom: Range;
  seconds: number;
  lead: number;
  /** Keep the look point in a focus band (true) or not. */
  focus: boolean;
};

export const defaults: OrbitMotion = {
  look: [[620, 360], [980, 640]],
  yaw: [26, -26],
  tilt: [20, 30],
  turn: [-8, -16],
  zoom: [0.6, 0.66],
  seconds: 4,
  lead: 1,
  focus: false,
};

export function view(t: number, props: Partial<OrbitMotion> = {}): View {
  const p = { ...defaults, ...props };
  const k = t / (p.seconds + p.lead);
  const m = ([a, b]: Range) => lerp(k, a, b);
  const x = m([p.look[0][0], p.look[1][0]]);
  const y = m([p.look[0][1], p.look[1][1]]);
  return { pose: { x, y, zoom: m(p.zoom), tilt: m(p.tilt), turn: m(p.turn), yaw: m(p.yaw) }, focus: p.focus ? [x, y] : undefined, layers: [] };
}
