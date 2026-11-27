/**
 * Cursor click, the motion: the arrow glides to a button, clicks with a dip, and the button's state changes.
 * Pure (no Remotion, no React): cursor-click.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Every time is on the shot clock `t` (seconds, frame 0 = `lead`): the glide runs `clickAt - travel` →
 *   `clickAt`, and with the defaults the cursor is already travelling at the cut.
 * - The glide is a gesture (an ease-in-out between two points, like a hand), so the cursor is a reveal: it
 *   arrives once and rests on the button. The press dip is not a move: it is `press`, for scale.
 * - One action per beat; hold about 0.5 s after the click before cutting.
 */
import type { View } from '../audit';
import { lerp, ramp } from '../path';
import { EASE } from '../tokens';

export type ClickMotion = {
  /** Where the cursor glides from and the button it clicks (px in the shot's frame). */
  from: [number, number];
  to: [number, number];
  /** Shot-clock seconds of the click, and how long the glide takes (0.6-0.8 s). */
  clickAt: number;
  travel: number;
  seconds: number;
  lead: number;
};

export const defaults: ClickMotion = { from: [420, 860], to: [1010, 560], clickAt: 1.5, travel: 0.7, seconds: 1.8, lead: 1 };

/** Seconds from the click to the dip's recovery. */
const DIP = 0.2;

export function view(t: number, props: Partial<ClickMotion> = {}): View & { press: number; done: boolean } {
  const p = { ...defaults, ...props };
  const k = EASE.inOut(ramp(t, p.clickAt - p.travel, p.clickAt));
  const d = t - p.clickAt;
  const press = d >= 0 && d <= DIP ? 1 - Math.abs(d - DIP / 2) / (DIP / 2) : 0;
  return {
    press,
    done: d >= 2 / 30,
    layers: [{ id: 'cursor', x: lerp(k, p.from[0], p.to[0]), y: lerp(k, p.from[1], p.to[1]), kind: 'reveal' }],
  };
}
