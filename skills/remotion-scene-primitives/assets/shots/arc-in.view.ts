/**
 * Arc in (a window swinging in on one arc about a pivot), the motion. Pure (no Remotion, no React): arc-in.tsx
 * renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - The shot clock `t` (seconds, frame 0 = `lead`) drives both windows. The swing is approach() plus a creep from
 *   `at`: full speed when it starts, still turning on the last frame (one trajectory, no settle, no second phase).
 * - The window beneath drifts on its own path (up and back, a slow roll) from the start: never parked, never
 *   moving with the front one.
 * - Keep the pivot in front of the stack: its near edge closer than the perspective distance drops the plane.
 */
import type { View } from '../audit';
import { approach } from '../path';

export type ArcMotion = {
  /** Sheet size, px (both windows are the same size). */
  w: number;
  h: number;
  /** Shot-clock second the swing starts (before `lead`: already under way at the cut). */
  at: number;
  /** Degrees on the arc when the swing starts, the pivot radius (px), the time constant (s). */
  start: number;
  radius: number;
  tau: number;
  /** Degrees per second it keeps turning once in: 1-2; under 1 it has all but stopped by the end. */
  creep: number;
  /** Where the front sheet ends up over the back one, px. */
  offset: [number, number];
  /** The (fixed) camera on the stage. */
  camera: { tilt: number; turn: number; zoom: number };
  seconds: number;
  lead: number;
};

export const defaults: ArcMotion = {
  w: 900,
  h: 600,
  at: 0,
  start: 62,
  radius: 1300,
  tau: 0.55,
  creep: 1.5,
  offset: [150, 150],
  camera: { tilt: 20, turn: -8, zoom: 0.78 },
  seconds: 3,
  lead: 1,
};

/** The swing's progress (0-1, never quite 1) at `t`, for dimming the window beneath. */
export const swingAt = (t: number, p: ArcMotion): number => approach(t, p.at, p.tau);

export function view(t: number, props: Partial<ArcMotion> = {}): View {
  const p = { ...defaults, ...props };
  const k = swingAt(t, p);
  const alpha = p.start * (1 - k) - p.creep * Math.max(0, t - p.at);
  const a = (alpha * Math.PI) / 180;
  return {
    pose: { x: (p.w + p.offset[0]) / 2, y: (p.h + p.offset[1]) / 2, zoom: p.camera.zoom, tilt: p.camera.tilt, turn: p.camera.turn, yaw: 0 },
    layers: [
      { id: 'back', x: 0, y: -5 * t, z: -8 * t, rz: -0.1 * t },
      {
        id: 'front',
        x: p.offset[0] + p.radius * Math.sin(a),
        y: p.offset[1] - 200 * (1 - k),
        // past the pivot's low point the creep carries it on back, not forward again: z never reverses
        z: 16 + Math.sign(a) * p.radius * (1 - Math.cos(a)),
        rx: 8 * (1 - k),
        ry: -0.6 * alpha,
        rz: 4 * (1 - k),
        opacity: t >= p.at ? 1 : 0,
      },
    ],
  };
}
