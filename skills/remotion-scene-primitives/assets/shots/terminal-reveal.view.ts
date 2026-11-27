/**
 * Terminal reveal, the motion: a text screen draws itself one character cell at a time on a schedule. Pure (no
 * Remotion, no React): terminal-reveal.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - The schedule returns shot-clock seconds (frame 0 = `lead`): with the defaults the logo is filling and the first
 *   line sweeping at the cut, not a blank screen waiting for it.
 * - Cells are reveals: each appears once and stays; a scramble is a few frames of other glyphs in place, never a
 *   move. Spaces never appear.
 */
import type { View } from '../audit';

/** The shot-clock second each cell appears, or null for never. */
export type Schedule = (row: number, col: number) => number | null;

export type RevealMotion = {
  rows: string[];
  schedule: Schedule;
  /** Seconds a cell scrambles before settling; 0 for a quieter fade-in over `fade`. */
  scramble: number;
  fade: number;
  seconds: number;
  lead: number;
};

/** A sample screen and schedule: block-art logo first, then the text lines, the rule, the rest. */
export const defaults: RevealMotion = {
  rows: [
    '██▀▀██      xxxxx xxxxxxx xxxx',
    '██  ██      xxx xxxxxxxxx',
    '██▄▄██      xxxxxxx xxxx xxxxxx',
    '',
    '─────────────────────────────────────────',
    'xxxx xxxxxxx xxxxx xxx',
    'xxxxxxxxx xxxx xxxxxx xxxxxx xxxx',
    'xxx xxxxx xxxxxxx',
    '',
    '> xxxxx',
  ],
  schedule: (r, c) => {
    if (r <= 2 && c < 8) return 0.3 + r * 0.1 + c * 0.05;
    if (r <= 2) return 0.8 + r * 0.15 + (c - 12) * 0.035;
    if (r === 4) return 1.6 + c * 0.02;
    return 1.9 + (r - 5) * 0.25 + c * 0.03;
  },
  scramble: 0.1,
  fade: 0.13,
  seconds: 3,
  lead: 1,
};

/** A cell at `t`: whether it is on screen, its age in seconds, and whether it is still scrambling. */
export function cellState(t: number, at: number | null, p: Pick<RevealMotion, 'scramble'> = defaults): { shown: boolean; age: number; scrambling: boolean } {
  if (at === null || t < at) return { shown: false, age: 0, scrambling: false };
  const age = t - at;
  return { shown: true, age, scrambling: p.scramble > 0 && age < p.scramble };
}

export function view(t: number, props: Partial<RevealMotion> = {}): View {
  const p = { ...defaults, ...props };
  return {
    layers: p.rows.flatMap((row, r) =>
      [...row].flatMap((ch, c) => {
        if (ch === ' ') return [];
        const s = cellState(t, p.schedule(r, c), p);
        const opacity = !s.shown ? 0 : p.scramble > 0 ? 1 : Math.min(1, (s.age + 1 / 30) / p.fade);
        return [{ id: `${r}:${c}`, x: c, y: r, opacity, kind: 'reveal' as const }];
      }),
    ),
  };
}
