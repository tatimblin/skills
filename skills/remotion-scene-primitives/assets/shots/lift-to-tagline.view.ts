/**
 * Lift to tagline, the motion: the hero tilts back and carries on up out of frame while a two-line tagline
 * resolves under it. Pure (no Remotion, no React): lift-to-tagline.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - The hero lifts at one constant speed (match the speed it had in the shot before), linear and unclamped: it is
 *   moving on the first frame and still moving as it leaves. It never settles.
 * - Times are on the shot clock (seconds, frame 0 = `lead`): the hero passes its rest pose at `passAt` (the cut,
 *   by default); the tagline's first line is already resolving at the cut, the second follows.
 * - The tagline lines are reveals: they arrive once and rest.
 */
import type { View } from '../audit';
import { ramp } from '../path';
import { EASE } from '../tokens';

export type LiftMotion = {
  /** Shot-clock seconds the hero passes its rest pose (y 0, rotateX `tilt`). */
  passAt: number;
  /** Hero lift in px per second, and its tilt back in deg per second from `tilt`. */
  rise: number;
  tilt: number;
  tiltRate: number;
  /** Shot-clock seconds the hero fades from and to (opacity 1 -> 0). */
  fade: [number, number];
  /** Shot-clock seconds each tagline line starts to resolve, and how long it takes. */
  lines: number[];
  reveal: number;
  /** Tagline rise, px. */
  lift: number;
  seconds: number;
  lead: number;
};

export const defaults: LiftMotion = {
  passAt: 1,
  rise: 324,
  tilt: 5,
  tiltRate: 7.5,
  fade: [1.7, 3],
  lines: [0.8, 1.1],
  reveal: 0.6,
  lift: 8,
  seconds: 2.6,
  lead: 1,
};

export function view(t: number, props: Partial<LiftMotion> = {}): View {
  const p = { ...defaults, ...props };
  const s = t - p.passAt;
  return {
    layers: [
      { id: 'hero', x: 0, y: -p.rise * s, rx: p.tilt + p.tiltRate * s, opacity: 1 - ramp(t, p.fade[0], p.fade[1]) },
      ...p.lines.map((at, i) => {
        const k = EASE.out(ramp(t, at, at + p.reveal));
        return { id: `line${i}`, x: 0, y: (1 - k) * p.lift, opacity: k, kind: 'reveal' as const };
      }),
    ],
  };
}
