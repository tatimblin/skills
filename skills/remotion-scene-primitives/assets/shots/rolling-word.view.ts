/**
 * Rolling word, the motion: a fixed prefix, the last word cycling. Pure (no Remotion, no React): rolling-word.tsx
 * renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Every time is on the shot clock `t` (seconds, frame 0 = `lead`): word k enters at `start + k * every`.
 * - Each word makes one upward move: it rises in (8 px, 0.3 s), keeps creeping up (`creep` px/s) while it holds,
 *   and leaves upward as the next rises in. Never down, never parked, so a cut lands on a word in motion.
 * - The slot's width eases from the old word's to the new one's, so the line re-centres as one move.
 */
import type { View } from '../audit';
import { ramp } from '../path';
import { EASE } from '../tokens';

export type RollingMotion = {
  /** How many words (the component uses its words' length). */
  count: number;
  /** Shot-clock seconds of the first word, and between words. */
  start: number;
  every: number;
  /** Rise in px for the entry and exit, and the creep in px per second while a word holds. */
  rise: number;
  creep: number;
  seconds: number;
  lead: number;
};

export const defaults: RollingMotion = { count: 3, start: 0, every: 1.1, rise: 8, creep: 3, seconds: 3.3, lead: 1 };

/** Each word as a reveal (y its offset, opacity its presence); `current` and `p` (its entry) drive the width. */
export function view(t: number, props: Partial<RollingMotion> = {}): View & { current: number; p: number } {
  const p = { ...defaults, ...props };
  const current = Math.max(0, Math.min(p.count - 1, Math.floor((t - p.start) / p.every)));
  const at = (k: number) => p.start + k * p.every;
  const enter = (k: number) => EASE.out(ramp(t, at(k), at(k) + 0.3));
  return {
    current,
    p: current === 0 ? 1 : enter(current),
    layers: Array.from({ length: p.count }, (_, k) => {
      const inP = k === 0 ? 1 : enter(k);
      const out = k === p.count - 1 ? 0 : EASE.out(ramp(t, at(k + 1), at(k + 1) + 0.3));
      const held = Math.max(0, Math.min(t, at(k + 1)) - at(k));
      const y = (1 - inP) * p.rise - out * p.rise - p.creep * held;
      return { id: `word${k}`, x: 0, y, opacity: Math.min(inP, 1 - out) * (t >= at(k) || k === 0 ? 1 : 0), kind: 'reveal' as const };
    }),
  };
}
