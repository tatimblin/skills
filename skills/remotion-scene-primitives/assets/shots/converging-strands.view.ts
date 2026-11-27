/**
 * Converging strands, the motion. Pure (no Remotion, no React): converging-strands.tsx renders it, scripts/test
 * audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Everything runs on the shot clock `t` (seconds, frame 0 = `lead`): strand i draws from `start + i * stagger`,
 *   so with the defaults the field is mid-draw at the cut.
 * - The panel drifts at one constant speed, unclamped; each label drifts faster (parallax), each at its own rate,
 *   so no two move as one.
 * - Strands, the output line and the marker are reveals (their `opacity` is how much is drawn or shown).
 * - The field is seeded (rand), identical on every frame and every render.
 */
import type { Layer, View } from '../audit';
import { rand, ramp } from '../path';
import { EASE } from '../tokens';

export const W = 1600;
export const H = 900;

export type StrandsMotion = {
  /** Strands, and labelled squares riding near their origins. */
  count: number;
  labels: number;
  /** Shot-clock seconds of the first strand, between strands, and each strand's draw. */
  start: number;
  stagger: number;
  draw: number;
  /** When the output line draws from the convergence point, and for how long. */
  outAt: number;
  outFor: number;
  /** The panel's drift in px per second (negative: leftwards), and the labels' parallax over it. */
  drift: number;
  parallax: number;
  /** The convergence point, as fractions of the panel. */
  meet: [number, number];
  seed: string;
  seconds: number;
  lead: number;
};

export const defaults: StrandsMotion = {
  count: 40,
  labels: 4,
  start: 0,
  stagger: 0.067,
  draw: 1.2,
  outAt: 2.4,
  outFor: 0.8,
  drift: -14,
  parallax: 1.3,
  meet: [0.72, 0.5],
  seed: 'strand',
  seconds: 3.5,
  lead: 1,
};

/** The strand field: each strand's origin and its path to the convergence point (then on to the right edge). */
export function strands(p: Pick<StrandsMotion, 'count' | 'meet' | 'seed'>): { x: number; y: number; d: string }[] {
  const [cx, cy] = [W * p.meet[0], H * p.meet[1]];
  return Array.from({ length: p.count }, (_, i) => {
    const y = H * (0.05 + 0.9 * rand(`${p.seed}y${i}`));
    const x = W * 0.08 * rand(`${p.seed}x${i}`);
    return { x, y, d: `M ${x} ${y} C ${cx * 0.5} ${y}, ${cx * 0.7} ${cy}, ${cx} ${cy}` };
  });
}

/** Label i's parallax factor over the panel's drift: `parallax`, give or take 15%, its own. */
export const labelRate = (i: number, p: Pick<StrandsMotion, 'parallax' | 'seed'>): number => p.parallax * (0.85 + 0.3 * rand(`${p.seed}l${i}`));

export function view(t: number, props: Partial<StrandsMotion> = {}): View {
  const p = { ...defaults, ...props };
  const field = strands(p);
  const drift = p.drift * t;
  const lines: Layer[] = field.map((_, i) => ({ id: `strand${i}`, x: 0, y: 0, opacity: EASE.inOut(ramp(t, p.start + i * p.stagger, p.start + i * p.stagger + p.draw)), kind: 'reveal' }));
  const out = EASE.inOut(ramp(t, p.outAt, p.outAt + p.outFor));
  const labels: Layer[] = Array.from({ length: Math.min(p.labels, field.length) }, (_, i) => {
    const s = field[(i * 5 + 3) % field.length];
    return { id: `label${i}`, x: s.x + drift * labelRate(i, p), y: s.y };
  });
  return {
    layers: [
      { id: 'panel', x: drift, y: 0, rx: 30, ry: -15, rz: -8 },
      ...labels,
      ...lines,
      { id: 'out', x: 0, y: 0, opacity: out, kind: 'reveal' },
    ],
  };
}
