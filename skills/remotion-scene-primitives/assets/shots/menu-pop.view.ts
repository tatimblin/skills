/**
 * Menu pop, the motion: a menu blurs in, the highlight walks to the pick, the menu closes. Pure (no Remotion, no
 * React): menu-pop.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Every time is on the shot clock `t` (seconds, frame 0 = `lead`); with the defaults the menu is opening at the
 *   cut.
 * - The menu and its highlight are reveals: the menu arrives once (rise, scale, blur) and leaves by opacity only;
 *   the highlight walks one way to `pick` and stops there. Nothing comes back.
 */
import type { View } from '../audit';
import { lerp, ramp } from '../path';
import { EASE } from '../tokens';

export type MenuMotion = {
  /** The row index picked, and the row height in px. */
  pick: number;
  rowH: number;
  /** Shot-clock seconds the menu opens and the pick lands; it closes 0.3 s after the pick. */
  openAt: number;
  pickAt: number;
  seconds: number;
  lead: number;
};

export const defaults: MenuMotion = { pick: 3, rowH: 52, openAt: 0.9, pickAt: 2.1, seconds: 2.4, lead: 1 };

export function view(t: number, props: Partial<MenuMotion> = {}): View & { open: number; picked: boolean } {
  const p = { ...defaults, ...props };
  const open = EASE.out(ramp(t, p.openAt, p.openAt + 0.25));
  const close = 1 - ramp(t, p.pickAt + 0.3, p.pickAt + 0.5);
  const hl = EASE.inOut(ramp(t, p.openAt + 0.35, p.pickAt)) * p.pick;
  return {
    open,
    picked: t >= p.pickAt + 0.4,
    layers: [
      { id: 'menu', x: 0, y: (1 - open) * -4, scale: 0.98 + 0.02 * open, opacity: open * close, kind: 'reveal' },
      { id: 'highlight', x: 0, y: hl * p.rowH, opacity: open * close, kind: 'reveal' },
    ],
  };
}
