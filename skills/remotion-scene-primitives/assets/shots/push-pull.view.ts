/**
 * Push / pull (a face-on 2D camera), the motion. Pure (no Remotion, no React): push-pull.tsx renders it,
 * scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Keys are on the shot clock `t` (seconds, frame 0 = `lead`); the camera glides through them on a monotone
 *   spline with carry ends (path.ts `spline`): moving on the first and the last frame, never stopping on a key.
 * - One move per shot: a push that keeps drifting into the detail, or a pull-back that keeps widening. Push and pull
 *   are two shots (or a cut between them), not one move out and back.
 */
import type { View } from '../audit';
import { spline, type Key } from '../path';

/** At `t` seconds on the shot clock, content point (x, y) is at frame centre at `zoom`. */
export type CamKey = { t: number; x: number; y: number; zoom: number };

export type PushMotion = {
  /** Camera keys; times must increase. The first key may sit before the cut (t < lead). */
  keys: CamKey[];
  seconds: number;
  lead: number;
};

export const defaults: PushMotion = {
  keys: [
    { t: 0, x: 960, y: 540, zoom: 1 },
    { t: 1.4, x: 1150, y: 680, zoom: 2.3 },
    { t: 4.4, x: 1260, y: 730, zoom: 2.5 },
  ],
  seconds: 3.4,
  lead: 1,
};

export function view(t: number, props: Partial<PushMotion> = {}): View {
  const p = { ...defaults, ...props };
  const f = (pick: (k: CamKey) => number) => spline(t, p.keys.map((k): Key<number> => [k.t, pick(k)]), 'carry');
  return { pose: { x: f((k) => k.x), y: f((k) => k.y), zoom: f((k) => k.zoom), tilt: 0, turn: 0, yaw: 0 }, layers: [] };
}
