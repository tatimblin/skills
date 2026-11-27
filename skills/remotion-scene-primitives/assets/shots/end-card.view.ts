/**
 * End card sequence, the motion: feature -> availability -> lockup, separate centred cards on black, each resolving
 * out of a blur. Pure (no Remotion, no React): end-card.tsx renders it.
 *
 * Exempt from the cut-into-motion audit (scripts/test/shots.test.mjs): an end card's start is the beat. It resolves
 * out of black on its first frame, so it begins at rest on purpose, and the cards are static by design. `lead`
 * defaults to 0 for the same reason.
 *
 * Invariants to keep if you copy and edit this file:
 * - Each card fades in over `fadeIn` with blur 12 -> 0 (EASE.out, no scale bounce) and out over `fadeOut`, except
 *   the last, which never fades: the film cuts to black on its final frame.
 * - Cards never overlap: card i is on screen for holds[i] seconds, back to back.
 */
import type { View } from '../audit';
import { ramp } from '../path';
import { EASE } from '../tokens';

export type EndMotion = {
  /** Seconds each card is on screen, fades included: lines 1.5-2, the lockup 3-5. */
  holds: number[];
  fadeIn: number;
  fadeOut: number;
  /** Blur a card resolves from, px. */
  blur: number;
  seconds: number;
  lead: number;
};

export const defaults: EndMotion = { holds: [1.8, 1.8, 4], fadeIn: 0.7, fadeOut: 0.45, blur: 12, seconds: 7.6, lead: 0 };

/** Each card as a reveal layer: `opacity` is its fade (in times out), `y` 0. Blur is (1 - fade-in) * blur. */
export function view(t: number, props: Partial<EndMotion> = {}): View {
  const p = { ...defaults, ...props };
  return {
    layers: p.holds.map((hold, i) => {
      const s0 = p.lead + p.holds.slice(0, i).reduce((a, b) => a + b, 0);
      const s1 = s0 + hold;
      const last = i === p.holds.length - 1;
      const inP = EASE.out(ramp(t, s0, s0 + p.fadeIn));
      const outP = last ? 1 : 1 - ramp(t, s1 - p.fadeOut, s1);
      const on = t >= s0 && (last || t < s1);
      return { id: `card${i}`, x: 0, y: 0, opacity: on ? inP * outP : 0, kind: 'reveal' as const };
    }),
  };
}

/** The blur of card i at shot-clock `t`, px. */
export function blurAt(t: number, i: number, props: Partial<EndMotion> = {}): number {
  const p = { ...defaults, ...props };
  const s0 = p.lead + p.holds.slice(0, i).reduce((a, b) => a + b, 0);
  return (1 - EASE.out(ramp(t, s0, s0 + p.fadeIn))) * p.blur;
}
