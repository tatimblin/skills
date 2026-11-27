/**
 * Orbit ring with a comet, the motion. Pure (no Remotion, no React): orbit-ring.tsx renders it, scripts/test
 * audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Everything runs on the shot clock `t` (seconds, frame 0 = `lead`). The comet runs at one constant speed, one
 *   step per `every` seconds, already on its way at the cut: never an ease between steps (that stops it on each).
 * - The camera's ranges go from their first value at t = 0 to their second on the last frame, linear, one way.
 * - The comet is reported by its distance along the ring (x, px of arc), so its one move reads as one move.
 * - Labels are reveals: they brighten as the comet nears and dim after; they never move.
 */
import type { Layer, View } from '../audit';
import { lerp } from '../path';

/** Ring radius and the svg centre (the svg is 2C square). */
export const R = 700;
export const C = 800;
/** A point on the ring at fraction `f` (0 the top, clockwise), at radius `r`. */
export const onRing = (f: number, r = R): [number, number] => [C + r * Math.sin(f * 2 * Math.PI), C - r * Math.cos(f * 2 * Math.PI)];

export type Range = [number, number];

export type OrbitRingMotion = {
  /** Steps evenly round the ring (the component uses its steps' length). */
  count: number;
  /** Seconds per step: the comet's speed is one step per `every`. */
  every: number;
  /** Where the comet's head is at t = 0, as a fraction of the ring. */
  from: number;
  /** The camera: look point (plane px), zoom, tilt and roll ranges, t = 0 → the last frame. */
  look: [number, number];
  zoom: Range;
  tilt: Range;
  turn: Range;
  seconds: number;
  lead: number;
};

export const defaults: OrbitRingMotion = {
  count: 5,
  every: 1.8,
  from: 0,
  look: [C, C],
  zoom: [0.72, 0.78],
  tilt: [58, 56],
  turn: [-15, -18],
  seconds: 4,
  lead: 1,
};

/** The comet's head (fraction of the ring, past 1 wraps) at shot-clock `t`. */
export const headAt = (t: number, p: Pick<OrbitRingMotion, 'count' | 'every' | 'from'>): number => p.from + t / (p.every * p.count);

/** How lit step `i` is (0-1) with the head at `head`. */
export const nearAt = (head: number, i: number, count: number): number => {
  const d = Math.abs((((head - i / count) % 1) + 1.5) % 1 - 0.5);
  return Math.max(0, 1 - d * count * 1.5);
};

export function view(t: number, props: Partial<OrbitRingMotion> = {}): View {
  const p = { ...defaults, ...props };
  const k = t / (p.seconds + p.lead);
  const m = ([a, b]: Range) => lerp(k, a, b);
  const head = headAt(t, p);
  const labels: Layer[] = Array.from({ length: p.count }, (_, i) => {
    const [x, y] = onRing(i / p.count, R + 110);
    return { id: `step${i}`, x, y, opacity: 0.45 + 0.55 * nearAt(head, i, p.count), kind: 'reveal' };
  });
  return {
    pose: { x: p.look[0], y: p.look[1], zoom: m(p.zoom), tilt: m(p.tilt), turn: m(p.turn), yaw: 0 },
    focus: onRing(head),
    layers: [{ id: 'comet', x: head * 2 * Math.PI * R, y: 0 }, ...labels],
  };
}
