/**
 * Stream-in, the motion: rows arriving blurred, low and transparent, settling sharp with no bounce. Pure (no
 * Remotion, no React): stream-in.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Row i starts at `start + i * stagger` on the shot clock (seconds, frame 0 = `lead`): with the defaults the
 *   stream is already arriving at the cut (rows before it have landed, one is mid-flight).
 * - Rows are reveals: each arrives once and may rest; none reverses or moves twice. Rows keep their full height
 *   from the start (they only fade and rise), so the layout never jumps.
 */
import type { View } from '../audit';
import { springAt } from '../path';

export type StreamMotion = {
  /** How many rows (the component uses its rows' length). */
  count: number;
  /** Shot-clock seconds of the first row, and between rows: 0.12-0.25 rows, 0.8-1.2 blocks, 0.7-1.5 events. */
  start: number;
  stagger: number;
  /** Rise in px and blur in px at the start of a row's entry. */
  rise: number;
  blur: number;
  seconds: number;
  lead: number;
};

export const defaults: StreamMotion = { count: 12, start: 0, stagger: 0.18, rise: 8, blur: 6, seconds: 2, lead: 1 };

/** Each row's arrival (0-1) at shot-clock `t`, as a reveal layer: y is its remaining rise. */
export function view(t: number, props: Partial<StreamMotion> = {}): View {
  const p = { ...defaults, ...props };
  return {
    layers: Array.from({ length: p.count }, (_, i) => {
      const k = springAt(t, p.start + i * p.stagger, { damping: 200 });
      return { id: `row${i}`, x: 0, y: (1 - k) * p.rise, opacity: k, kind: 'reveal' as const };
    }),
  };
}
