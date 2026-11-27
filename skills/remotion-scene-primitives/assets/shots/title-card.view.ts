/**
 * Title card, the motion: one centred line resolving out of blur, fading out at the end. Pure (no Remotion, no
 * React): title-card.tsx renders it.
 *
 * EXEMPT from the cut-into-motion audit: a card's start is the beat (it resolves out of black), so it begins at
 * rest on purpose and `lead` defaults to 0. Everything around it (the shot it dissolves out of) still cuts in
 * on motion.
 *
 * Invariants to keep if you copy and edit this file: one fade in (`fade` s, with the blur) and one fade out over
 * the last `fade` s; no movement, no scale; the card fills its Sequence.
 */
import type { View } from '../audit';
import { ramp } from '../path';
import { EASE } from '../tokens';

export type TitleMotion = { fade: number; blur: number; seconds: number; lead: number };

export const defaults: TitleMotion = { fade: 0.4, blur: 6, seconds: 2, lead: 0 };

export function view(t: number, props: Partial<TitleMotion> = {}): View & { blur: number } {
  const p = { ...defaults, ...props };
  const end = p.seconds + p.lead;
  const inP = ramp(t, 0, p.fade);
  const opacity = Math.min(inP, 1 - ramp(t, end - p.fade, end));
  return { blur: (1 - EASE.out(inP)) * p.blur, layers: [{ id: 'title', x: 0, y: 0, opacity, kind: 'reveal' }] };
}
