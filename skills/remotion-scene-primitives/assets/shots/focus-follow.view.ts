/**
 * Focus follow, the motion: a feed grows a row at a time and glides up at one speed, so each new row reaches the
 * anchor (the focus band) about `land` seconds after it arrives while older rows go soft and dim. Pure (no Remotion,
 * no React): focus-follow.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Every time is on the shot clock `t` (seconds, frame 0 = `lead`): with the defaults the feed is already gliding
 *   and a row is still settling at the cut.
 * - The feed is one object on one linear move: row i is at the anchor at `start + i * every + land`. Never a scroll
 *   that eases to each row and stops (that is a move per row).
 * - Rows are reveals: each arrives once (opacity + a 10 px rise, a no-bounce settle); their age only dims and blurs.
 */
import type { View } from '../audit';

export type FeedMotion = {
  count: number;
  rowHeight: number;
  /** Shot-clock seconds of the first row, and between rows: 0.3-0.5 list rows, 1-1.5 meaningful events. */
  start: number;
  every: number;
  /** Seconds from a row's arrival to its reaching the anchor. */
  land: number;
  /** Where the newest row sits, 0-1 of the frame height (the component's `frameHeight`). */
  anchor: number;
  seconds: number;
  lead: number;
};

export const defaults: FeedMotion = { count: 8, rowHeight: 124, start: 0.3, every: 1.2, land: 0.3, anchor: 0.58, seconds: 6, lead: 1 };

/** A no-bounce settle from 0 to 1 starting at `s0`: the curve of Remotion's spring({ damping: 200 }). */
export const settle = (s: number, s0: number): number => {
  const x = (s - s0) * 10;
  return x <= 0 ? 0 : 1 - Math.exp(-x) * (1 + x);
};

/** Row i's arrival (0-1) and age (rows newer than it, fractional) at `t`. */
export function rowState(t: number, i: number, props: Partial<FeedMotion> = {}): { p: number; age: number } {
  const q = { ...defaults, ...props };
  let shown = 0;
  for (let j = 0; j < q.count; j++) shown += settle(t, q.start + j * q.every);
  return { p: settle(t, q.start + i * q.every), age: Math.max(0, shown - 1 - i) };
}

export function view(t: number, props: Partial<FeedMotion> = {}): View {
  const p = { ...defaults, ...props };
  const scroll = (p.rowHeight * (t - p.start - p.land)) / p.every;
  return {
    layers: [
      { id: 'feed', x: 0, y: -scroll },
      ...Array.from({ length: p.count }, (_, i) => {
        const { p: k, age } = rowState(t, i, p);
        return { id: `row${i}`, x: 0, y: i * p.rowHeight + (1 - k) * 10, opacity: k * Math.max(0.4, 1 - age * 0.15), kind: 'reveal' as const };
      }),
    ],
  };
}
