/**
 * Card cascade (cards tumbling up through space), the motion. Pure (no Remotion, no React): card-cascade.tsx
 * renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - The shot clock `t` (seconds, frame 0 = `lead`) drives every card. Card i passes the frame centre at a constant
 *   speed, unclamped: before its turn it is still travelling up from below the frame, after it, on up and out. So
 *   every card is moving on every frame, and the first is already a second up the frame at the cut.
 * - The last card slows toward the centre on an approach() plus a creep: it never stops (no ease to rest). Its turn
 *   to face-on rides the same progress, so it never reverses.
 * - A card's depth layers converge from its start on a decay (full speed at once, never an ease from rest).
 */
import type { View } from '../audit';

export type CardAngles = { ry: number; rz: number };

export type CascadeMotion = {
  /** Each card's own tumble, deg (the component takes these with each card's layers). */
  cards: CardAngles[];
  /** Shot-clock seconds between cards, and a passing card's time across the frame. */
  stagger: number;
  travel: number;
  /** The last card's slow-down (time constant, s) and creep (progress per second once in). */
  tau: number;
  creep: number;
  seconds: number;
  lead: number;
};

export const defaults: CascadeMotion = {
  cards: [
    { ry: -24, rz: 18 },
    { ry: -12, rz: 26 },
    { ry: -20, rz: 10 },
  ],
  stagger: 2.7,
  travel: 3.7,
  tau: 1.1,
  creep: 0.04,
  seconds: 8,
  lead: 1,
};

/** Progress of card i at `t`: 0 entering at the bottom, 0.5 at centre, 1 leaving at the top. */
export function progress(t: number, i: number, p: CascadeMotion): number {
  const s = t - i * p.stagger;
  if (i < p.cards.length - 1) return s / p.travel;
  const v0 = 0.5 / p.tau + p.creep; // its speed on arrival: before it, a straight line at that speed
  return s < 0 ? v0 * s : 0.5 * (1 - Math.exp(-s / p.tau)) + p.creep * s;
}

/** How far card i's depth layers are still apart (1 at its start, decaying, never eased). */
export function explodeAt(t: number, i: number, p: CascadeMotion): number {
  const s = t - i * p.stagger;
  return s < 0 ? 1 : Math.exp(-s / 0.6);
}

export function view(t: number, props: Partial<CascadeMotion> = {}): View {
  const p = { ...defaults, ...props };
  return {
    layers: p.cards.map((c, i) => {
      const k = progress(t, i, p);
      const last = i === p.cards.length - 1;
      return {
        id: `card${i}`,
        x: 300 - k * 500,
        y: 600 - k * 1300,
        rx: 10,
        ry: last ? c.ry + (-5 - c.ry) * k * 2 : c.ry,
        rz: c.rz * (1 - k * 0.7),
        opacity: k < -0.25 ? 0 : 1,
      };
    }),
  };
}
