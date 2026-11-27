/**
 * Type-only list scroll, the motion: a column of names scrolling steadily up. Pure (no Remotion, no React):
 * list-scroll.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - The list is one object on one linear move, `speed` px/s on the shot clock `t` (frame 0 = `lead`): already
 *   scrolling at the cut, still scrolling on the last frame.
 * - `y` is the unwrapped scroll; a looping renderer wraps it by the list's height (drawn twice, so the wrap is
 *   seamless), which is why the motion here never jumps.
 */
import type { View } from '../audit';

export type ListMotion = {
  /** px/s at 1080p: 40-60. */
  speed: number;
  seconds: number;
  lead: number;
};

export const defaults: ListMotion = { speed: 50, seconds: 8, lead: 1 };

export function view(t: number, props: Partial<ListMotion> = {}): View {
  const p = { ...defaults, ...props };
  return { layers: [{ id: 'list', x: 0, y: -t * p.speed }] };
}
