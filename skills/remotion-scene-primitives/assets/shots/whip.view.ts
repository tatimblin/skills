/**
 * Whip, the motion: a fast blurred re-angle of the same object, inside a stage that is already turning. Pure (no
 * Remotion, no React): whip.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - The stage carries a steady turn, tilt and push for the whole shot, so it is moving on the first frame and still
 *   moving after the whip; the whip adds to that drift in the same direction on every field (no reversal).
 * - `at` is on the shot clock (seconds, frame 0 = `lead`); the blur and glint are functions of the whip's progress
 *   only (sin(p·π): 0 at both ends).
 */
import type { View } from '../audit';
import { ramp } from '../path';
import { EASE } from '../tokens';

export type WhipMotion = {
  /** Shot-clock seconds the whip starts, and how long it takes (0.6-1 s re-angle; 0.3 s pan). */
  at: number;
  duration: number;
  /** The stage before and after the whip (deg, deg, scale). */
  from: { tilt: number; turn: number; zoom: number };
  to: { tilt: number; turn: number; zoom: number };
  /** The steady carry per second, same signs as the whip. */
  drift: { tilt: number; turn: number; zoom: number };
  /** The whip's curve; strong in-out. */
  ease: (k: number) => number;
  /** Peak blur, px. */
  blur: number;
  seconds: number;
  lead: number;
};

export const defaults: WhipMotion = {
  at: 1.5,
  duration: 0.8,
  from: { tilt: 62, turn: 0, zoom: 1 },
  to: { tilt: 70, turn: -25, zoom: 1.8 },
  drift: { tilt: 2.5, turn: -4.5, zoom: 0.04 },
  ease: EASE.inOut,
  blur: 14,
  seconds: 1.6,
  lead: 1,
};

/** The whip's progress (0-1) and its smear (0 at both ends, 1 mid-move) at shot-clock `t`. */
export function whipAt(t: number, props: Partial<WhipMotion> = {}): { p: number; smear: number } {
  const o = { ...defaults, ...props };
  const p = o.ease(ramp(t, o.at, o.at + o.duration));
  return { p, smear: Math.sin(p * Math.PI) };
}

export function view(t: number, props: Partial<WhipMotion> = {}): View {
  const o = { ...defaults, ...props };
  const { p } = whipAt(t, o);
  const f = (k: 'tilt' | 'turn' | 'zoom') => o.from[k] + (o.to[k] - o.from[k]) * p + o.drift[k] * t;
  return { pose: { x: 0, y: 0, zoom: f('zoom'), tilt: f('tilt'), turn: f('turn'), yaw: 0 }, layers: [] };
}
