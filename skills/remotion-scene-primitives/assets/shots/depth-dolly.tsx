/**
 * Depth dolly: the camera flies forward through layered planes of floating fragments; blur grows with distance
 * from the focal plane and nodes light in turn. Motion lives in depth-dolly.view.ts (pure); this file only renders
 * it. Needs ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; keep `filter` on each fragment, never on the
 * preserve-3d parent (a parent filter flattens the scene); drop fragments that pass the lens (z > 800).
 */
import React from 'react';
import { useShot } from '../useShotTime';
import { camAt, defaults, view, type DollyMotion, type Frag } from './depth-dolly.view';

export { camAt, defaults, floatOf, view, type DollyMotion, type Frag } from './depth-dolly.view';

export type DepthDollyProps = Partial<DollyMotion> & {
  /** Draws one fragment; `lit` is 0-1 for a node, 0 otherwise. Mono text, nodes boxed, by default. */
  renderFrag?: (frag: Frag, lit: number) => React.ReactNode;
  /** px of distance from the focal plane per px of blur. */
  blurPer?: number;
  clock?: number;
};

const defaultFrag = (f: Frag, lit: number) => (
  <div
    style={{
      whiteSpace: 'nowrap', fontFamily: "'JetBrains Mono', monospace", fontSize: f.node ? 22 : 16, letterSpacing: f.node ? '0.12em' : 0,
      color: f.node ? `rgba(255,255,255,${0.4 + 0.6 * lit})` : 'rgba(255,255,255,0.35)', padding: f.node ? '10px 16px' : 0,
      boxShadow: f.node ? `inset 0 0 0 1px rgba(255,255,255,${0.25 + 0.6 * lit})` : undefined,
    }}
  >
    {f.text}
  </div>
);

export const DepthDolly: React.FC<DepthDollyProps> = ({ renderFrag = defaultFrag, blurPer = 80, clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const p = { ...defaults, ...motion, lead, seconds: motion.seconds ?? seconds };
  const v = view(t, p);
  const cam = camAt(t, p);
  const layer = new Map(v.layers.map((l) => [l.id, l]));
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000', perspective: p.perspective }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', transformStyle: 'preserve-3d' }}>
        {p.frags.map((f, i) => {
          const l = layer.get(`frag${i}`)!;
          const z = (l.z ?? 0) + cam.z;
          if (z > 800) return null; // behind the lens
          const lit = layer.get(`lit${i}`)?.opacity ?? 0;
          return (
            <div
              key={i}
              style={{ position: 'absolute', translate: '-50% -50%', transform: `translate3d(${l.x + cam.x}px, ${l.y}px, ${z}px)`, filter: `blur(${Math.abs(z - p.focusZ) / blurPer}px)` }}
            >
              {renderFrag(f, lit)}
            </div>
          );
        })}
      </div>
    </div>
  );
};
