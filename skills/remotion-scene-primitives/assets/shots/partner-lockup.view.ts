/**
 * Partner lockup, the motion: the partner's mark slides in to the left of yours while yours shifts right to make
 * room, then the names resolve under them; the pair keeps drifting. Pure (no Remotion, no React):
 * partner-lockup.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Both marks are objects: their slides are approach() curves (fast in, never a dead stop) on top of one shared
 *   slow drift, so neither is at rest on the first or the last frame, and they never move as one (the slides
 *   differ).
 * - Times are on the shot clock (seconds, frame 0 = `lead`): with the defaults the partner mark is mid-slide at
 *   the cut and the names begin on screen.
 * - The names are a reveal: they arrive once and rest.
 */
import type { View } from '../audit';
import { approach, ramp } from '../path';

export type PartnerMotion = {
  /** Shot-clock seconds the slide starts, and its time constant (95% there after 3 tau). */
  at: number;
  tau: number;
  /** Mark size, px; the gap between the marks is half of it. */
  size: number;
  /** How far the partner's mark travels in from, px. */
  from: number;
  /** The pair's shared drift, px per second: the same direction as the slides (rightward), or they reverse. */
  drift: number;
  /** Shot-clock seconds the names start after `at`, and how long they take. */
  namesAfter: number;
  namesFor: number;
  seconds: number;
  lead: number;
};

export const defaults: PartnerMotion = { at: 0.7, tau: 0.35, size: 96, from: 20, drift: 12, namesAfter: 0.3, namesFor: 0.4, seconds: 2, lead: 1 };

export function view(t: number, props: Partial<PartnerMotion> = {}): View {
  const p = { ...defaults, ...props };
  const k = approach(t, p.at, p.tau);
  const half = (p.size * 1.5) / 2;
  const d = p.drift * t;
  const n = ramp(t, p.at + p.namesAfter, p.at + p.namesAfter + p.namesFor);
  return {
    layers: [
      { id: 'theirs', x: -half - (1 - k) * p.from + d, y: 0, opacity: k },
      { id: 'ours', x: half * k + d, y: 0 },
      { id: 'names', x: d, y: 0, opacity: n, kind: 'reveal' },
    ],
  };
}
