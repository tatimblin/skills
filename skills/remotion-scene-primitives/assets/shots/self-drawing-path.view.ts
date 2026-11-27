/**
 * Self-drawing tree, the motion: a parent row and its children; the children indent, then a stem and an elbow
 * to each child draw themselves. Pure (no Remotion, no React): self-drawing-path.tsx renders it, scripts/test
 * audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Everything runs on the shot clock `t` (seconds, frame 0 = `lead`): with the defaults the children have
 *   indented and the stem is mid-draw at the cut.
 * - Every part is a reveal that happens once: rows slide right (each a little after the one above, so they don't
 *   move as one), the stem and the elbows draw (their `opacity` is how much is drawn). Nothing slides back.
 */
import type { Layer, View } from '../audit';
import { ramp } from '../path';
import { EASE } from '../tokens';

export type TreeMotion = {
  /** Children (the component uses its items' length). */
  count: number;
  /** Shot-clock seconds the indent starts; everything else follows it. */
  start: number;
  /** px the children indent, and the slide's length and per-row stagger (s). */
  indent: number;
  slide: number;
  slideStagger: number;
  /** The stem's draw (s), and each elbow's draw and stagger. */
  stem: number;
  elbow: number;
  elbowStagger: number;
  rowH: number;
  seconds: number;
  lead: number;
};

export const defaults: TreeMotion = { count: 4, start: 0.3, indent: 20, slide: 0.4, slideStagger: 0.05, stem: 0.8, elbow: 0.2, elbowStagger: 0.12, rowH: 64, seconds: 2.2, lead: 1 };

export function view(t: number, props: Partial<TreeMotion> = {}): View {
  const p = { ...defaults, ...props };
  const stemAt = p.start + p.slide;
  const rows: Layer[] = Array.from({ length: p.count }, (_, i) => {
    const s0 = p.start + i * p.slideStagger;
    return { id: `row${i}`, x: p.indent * EASE.out(ramp(t, s0, s0 + p.slide)), y: (i + 1) * p.rowH, kind: 'reveal' };
  });
  const elbows: Layer[] = Array.from({ length: p.count }, (_, i) => {
    const s0 = stemAt + p.stem * 0.75 + i * p.elbowStagger;
    return { id: `elbow${i}`, x: 0, y: (i + 1) * p.rowH, opacity: EASE.inOut(ramp(t, s0, s0 + p.elbow)), kind: 'reveal' };
  });
  return {
    layers: [{ id: 'stem', x: 0, y: 0, opacity: EASE.inOut(ramp(t, stemAt, stemAt + p.stem)), kind: 'reveal' }, ...rows, ...elbows],
  };
}
