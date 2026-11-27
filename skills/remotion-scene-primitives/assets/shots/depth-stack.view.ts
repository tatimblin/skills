/**
 * Depth stack (variants fanned diagonally in z), the motion. Pure (no Remotion, no React): depth-stack.tsx renders
 * it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - The shot clock `t` (seconds, frame 0 = `lead`) drives the rig and every panel. Panel i slides in from the right
 *   and back at `start + i * stagger` on an approach() (full speed at its start, never settling); with the
 *   defaults every entry has begun before the cut and the last is still sliding in.
 * - Every panel has its own drift on top of its entry, fast enough to read on the last frame (20-40 px/s): the rig
 *   never moves them as one (no rigid group).
 * - The rig (camera) pushes linearly the whole shot.
 */
import type { View } from '../audit';
import { approach } from '../path';

export type StackMotion = {
  /** How many panels (the component uses its panels' length). */
  count: number;
  /** Shot-clock seconds of the first entry, between entries, and the entry's time constant. */
  start: number;
  stagger: number;
  tau: number;
  /** Offset per panel, px: right, up, back. */
  step: [number, number, number];
  /** How far right each panel enters from, px. */
  from: number;
  /** Rig angles (deg) and push (zoom per second). */
  tilt: number;
  yaw: number;
  push: number;
  seconds: number;
  lead: number;
};

export const defaults: StackMotion = { count: 3, start: 0, stagger: 0.3, tau: 0.5, step: [220, -90, -300], from: 400, tilt: 15, yaw: -25, push: 0.03, seconds: 2.5, lead: 1 };

export function view(t: number, props: Partial<StackMotion> = {}): View {
  const p = { ...defaults, ...props };
  return {
    pose: { x: 0, y: 0, zoom: 1 + p.push * t, tilt: p.tilt, turn: 0, yaw: p.yaw },
    layers: Array.from({ length: p.count }, (_, i) => {
      const k = approach(t, p.start + i * p.stagger, p.tau);
      // each panel's own drift: different speeds and directions, so nothing moves rigidly with the rig
      const drift = [-20 - 6 * i, 6 - 4 * i, 10 + 6 * i];
      return {
        id: `panel${i}`,
        x: i * p.step[0] + (1 - k) * p.from + drift[0] * t,
        y: i * p.step[1] + drift[1] * t,
        z: i * p.step[2] + drift[2] * t,
        opacity: k * (1 - i * 0.15),
      };
    }),
  };
}
