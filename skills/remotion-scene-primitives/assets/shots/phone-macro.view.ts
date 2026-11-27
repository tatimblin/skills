/**
 * Phone macro, the motion: a phone screen as a steep tilted plane, the camera travelling down it at one speed.
 * Pure (no Remotion, no React): phone-macro.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - The travel is linear and unclamped on the shot clock (seconds, frame 0 = `lead`): the camera looks at `fromY`
 *   at t = 0 and at `toY` on the last frame, so it is already moving at the cut and still moving at the end. Never
 *   an ease from rest (1.x eased this from frame 0).
 * - Glass pops (popAt) are reveals on the same clock: an overshoot spring, the one bounce allowed.
 */
import type { View } from '../audit';
import { springAt } from '../path';

export type PhoneMotion = {
  /** The screen's native size, px. */
  width: number;
  height: number;
  /** Screen y (px) the camera looks at, at t = 0 and on the last frame. */
  fromY: number;
  toY: number;
  zoom: number;
  /** The plane's angles: rotateX, rotateZ, rotateY in deg. Flip turn and yaw for the payoff shot. */
  tilt: number;
  turn: number;
  yaw: number;
  /** Keep a focus band at this % of frame height, or null. */
  focus: number | null;
  seconds: number;
  lead: number;
};

export const defaults: PhoneMotion = { width: 390, height: 844, fromY: 120, toY: 640, zoom: 2.8, tilt: 30, turn: -10, yaw: -15, focus: 50, seconds: 3.5, lead: 1 };

export function view(t: number, props: Partial<PhoneMotion> = {}): View {
  const p = { ...defaults, ...props };
  const y = p.fromY + ((p.toY - p.fromY) * t) / (p.seconds + p.lead);
  return { pose: { x: p.width / 2, y, zoom: p.zoom, tilt: p.tilt, turn: p.turn, yaw: p.yaw }, focus: p.focus ?? undefined, layers: [] };
}

/** A glass control's pop (0 -> 1 with a little overshoot) at shot-clock `t`, popping at `at`. */
export function popAt(t: number, at: number): number {
  return springAt(t, at, { damping: 12, stiffness: 180 });
}
