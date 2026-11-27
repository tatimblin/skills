/**
 * Orbit ring with a comet: a ring lying back in 3D, labelled steps round it, a comet running step to step at one
 * speed, already moving at the cut. Motion lives in orbit-ring.view.ts (pure); this file only renders it. Needs
 * ../TiltedPlane, ../SelfDrawingPath (Comet), ../Slab, ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only (the head, the camera, each label's light);
 * labels lie on the plane, so a counter-rotation to keep them upright needs preserve-3d on every wrapper.
 */
import React from 'react';
import { Comet } from '../SelfDrawingPath';
import { TiltedPlane } from '../TiltedPlane';
import { useShot } from '../useShotTime';
import { C, R, defaults, headAt, onRing, view, type OrbitRingMotion } from './orbit-ring.view';

export { C, R, defaults, headAt, nearAt, onRing, view, type OrbitRingMotion } from './orbit-ring.view';

const RING = `M ${C} ${C - R} a ${R} ${R} 0 1 1 0 ${2 * R} a ${R} ${R} 0 1 1 0 ${-2 * R}`; // from the top, clockwise

export type OrbitRingProps = Partial<Omit<OrbitRingMotion, 'count'>> & {
  /** The step labels, evenly round the ring. */
  steps: string[];
  /** Draws one label; `light` is 0.45-1. Mono caps by default. */
  renderStep?: (step: string, i: number, light: number) => React.ReactNode;
  /** The ring itself, drawn in the 2C × 2C svg; the default is a hairline, a dotted inner ring and ticks. */
  ring?: React.ReactNode;
  /** The comet's colour, width and tail (fraction of the ring). */
  color?: string;
  width?: number;
  tail?: number;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
  perspective?: number;
};

const DefaultRing: React.FC = () => (
  <>
    <path d={RING} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={1.5} />
    <circle cx={C} cy={C} r={R - 60} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={2} strokeDasharray="1 9" />
    {Array.from({ length: 180 }, (_, i) => {
      const [x1, y1] = onRing(i / 180);
      return <line key={i} x1={x1} y1={y1} x2={C + (x1 - C) * 0.96} y2={C + (y1 - C) * 0.96} stroke="rgba(255,255,255,0.15)" strokeWidth={1} />;
    })}
  </>
);

const defaultStep = (s: string, _i: number, light: number) => (
  <div style={{ translate: '0 -50%', whiteSpace: 'nowrap', fontFamily: "'JetBrains Mono', monospace", fontSize: 26, letterSpacing: '0.15em', color: '#fff', opacity: light }}>{s}</div>
);

export const OrbitRing: React.FC<OrbitRingProps> = ({ steps, renderStep = defaultStep, ring = <DefaultRing />, color = '#fff', width = 2.5, tail = 0.2, clock, perspective = 1400, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const p = { ...defaults, ...motion, lead, seconds: motion.seconds ?? seconds, count: steps.length };
  const v = view(t, p);
  const head = headAt(t, p);
  return (
    <TiltedPlane width={2 * C} height={2 * C} from={v.pose} perspective={perspective}>
      <svg width={2 * C} height={2 * C} style={{ position: 'absolute', overflow: 'visible' }}>
        {ring}
        <Comet d={RING} head={head} tail={tail} width={width} color={color} />
      </svg>
      {steps.map((s, i) => {
        const l = v.layers.find((x) => x.id === `step${i}`)!;
        return (
          <div key={i} style={{ position: 'absolute', left: l.x, top: l.y, translate: '-50% 0' }}>
            {renderStep(s, i, l.opacity ?? 1)}
          </div>
        );
      })}
    </TiltedPlane>
  );
};
