/**
 * Instrument dial with a label carousel, the motion. Pure (no Remotion, no React): dial-carousel.tsx renders it,
 * scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Everything runs on the shot clock `t` (seconds, frame 0 = `lead`).
 * - The dial carries its speed: it turns one detent (`detent` deg) per `every` seconds and pulses faster at each
 *   swap (`pulse` < 1), but its speed never reaches zero, so it never parks between labels and never reverses.
 * - The push (zoom) is linear and unclamped: still pushing on the last frame.
 * - Readouts are reveals: each slides up and fades in at its swap, then gives way to the next.
 */
import type { Layer, View } from '../audit';
import { approach, lerp, ramp } from '../path';

export type DialMotion = {
  /** How many labels (the component uses its labels' length). */
  count: number;
  /** Shot-clock seconds of the first label, and between swaps. */
  start: number;
  every: number;
  /** Degrees the dial turns per swap, and how much faster it turns at a swap (0 steady, below 1 never stops). */
  detent: number;
  pulse: number;
  /** Seconds of the readout's crossfade, and px it slides up from. */
  fade: number;
  rise: number;
  /** The push: zoom at t = 0 and on the last frame. */
  push: [number, number];
  seconds: number;
  lead: number;
};

export const defaults: DialMotion = { count: 4, start: 0.8, every: 1.5, detent: 4, pulse: 0.6, fade: 0.15, rise: 24, push: [1, 1.05], seconds: 5, lead: 1 };

/** The dial's angle at `t`: a steady turn with a pulse at each swap; its speed stays above (1 - pulse) of the mean. */
export const dialTurn = (t: number, p: Pick<DialMotion, 'start' | 'every' | 'detent' | 'pulse'>): number => {
  const s = (t - p.start) / p.every;
  return p.detent * (s + (p.pulse * Math.sin(2 * Math.PI * s)) / (2 * Math.PI));
};

/** Which label is up at `t` (clamped to the list). */
export const stepAt = (t: number, p: Pick<DialMotion, 'start' | 'every' | 'count'>): number =>
  Math.max(0, Math.min(p.count - 1, Math.floor((t - p.start) / p.every)));

export function view(t: number, props: Partial<DialMotion> = {}): View {
  const p = { ...defaults, ...props };
  const zoom = lerp(t / (p.seconds + p.lead), p.push[0], p.push[1]);
  const readouts: Layer[] = Array.from({ length: p.count }, (_, i) => {
    const s0 = p.start + i * p.every;
    const inP = ramp(t, s0, s0 + p.fade);
    const out = i < p.count - 1 ? 1 - ramp(t, s0 + p.every, s0 + p.every + p.fade) : 1;
    return { id: `label${i}`, x: 0, y: p.rise * (1 - approach(t, s0, 0.15)), opacity: inP * out, kind: 'reveal' };
  });
  return {
    pose: { x: 0, y: 0, zoom, tilt: 62, turn: 0, yaw: 0 },
    layers: [{ id: 'dial', x: 0, y: 0, rz: dialTurn(t, p) }, ...readouts],
  };
}
