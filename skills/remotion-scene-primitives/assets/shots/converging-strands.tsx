/**
 * Converging strands: dozens of hairlines branch in from the left and merge into one line ending at a marker, on a
 * tilted panel drifting one way, labels drifting faster for parallax. Motion lives in converging-strands.view.ts
 * (pure); this file only renders it. Needs ../Slab, ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; keep preserve-3d on the panel (its slab) and
 * no filter or mask on it; the field stays seeded.
 */
import React from 'react';
import { Slab, type Depth } from '../Slab';
import { useShot } from '../useShotTime';
import { H, W, defaults, strands, view, type StrandsMotion } from './converging-strands.view';

export { H, W, defaults, labelRate, strands, view, type StrandsMotion } from './converging-strands.view';

export type ConvergingStrandsProps = Partial<Omit<StrandsMotion, 'labels'>> & {
  /** Item ids riding near the strand origins. */
  labels?: string[];
  /** The end marker ("LAUNCH v1.5"), or any node. */
  marker?: React.ReactNode;
  /** The panel's header (mono caps), if any. */
  header?: React.ReactNode;
  renderLabel?: (label: string, i: number) => React.ReactNode;
  stroke?: string;
  strokeWidth?: number;
  outStroke?: string;
  outWidth?: number;
  panel?: string;
  depth?: Depth;
  clock?: number;
  perspective?: number;
};

const mono = "'JetBrains Mono', monospace";
const defaultLabel = (l: string) => (
  <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontFamily: mono, fontSize: 14, letterSpacing: '0.08em', color: 'rgba(255,255,255,0.7)' }}>
    <span style={{ width: 8, height: 8, border: '1px solid rgba(255,255,255,0.6)' }} />
    {l}
  </div>
);

export const ConvergingStrands: React.FC<ConvergingStrandsProps> = ({
  labels = [],
  marker = 'LAUNCH',
  header,
  renderLabel = defaultLabel,
  stroke = 'rgba(255,255,255,0.35)',
  strokeWidth = 1,
  outStroke = '#fff',
  outWidth = 1.5,
  panel = '#0d0e10',
  depth = 'md',
  clock,
  perspective = 1400,
  ...motion
}) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const p = { ...defaults, ...motion, lead, seconds: motion.seconds ?? seconds, labels: labels.length };
  const v = view(t, p);
  const field = strands(p);
  const at = (id: string) => v.layers.find((l) => l.id === id)!;
  const pnl = at('panel');
  const out = at('out').opacity ?? 0;
  const [cx, cy] = [W * p.meet[0], H * p.meet[1]];
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000', perspective }}>
      <div
        style={{
          position: 'absolute', left: '50%', top: '50%', width: W, height: H, margin: `${-H / 2}px 0 0 ${-W / 2}px`, borderRadius: 24, background: panel,
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.06)', transformStyle: 'preserve-3d',
          transform: `rotateX(${pnl.rx}deg) rotateY(${pnl.ry}deg) rotateZ(${pnl.rz}deg) translateX(${pnl.x}px)`,
        }}
      >
        <Slab depth={depth} radius={24} />
        <svg width={W} height={H} style={{ position: 'absolute' }}>
          {field.map((s, i) => (
            <path key={i} d={s.d} pathLength={1} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeDasharray="1 1" strokeDashoffset={1 - (at(`strand${i}`).opacity ?? 0)} />
          ))}
          <path d={`M ${cx} ${cy} H ${W - 60}`} pathLength={1} fill="none" stroke={outStroke} strokeWidth={outWidth} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - out} />
        </svg>
        {labels.map((l, i) => {
          const L = at(`label${i}`);
          // the label's own drift, relative to the panel it rides on
          return (
            <div key={i} style={{ position: 'absolute', left: L.x - pnl.x + 12, top: L.y - 22 }}>
              {renderLabel(l, i)}
            </div>
          );
        })}
        {header ? <div style={{ position: 'absolute', left: 40, top: 30 }}>{header}</div> : null}
        <div style={{ position: 'absolute', left: cx + 40, top: cy - 40, opacity: out, fontFamily: mono, fontSize: 18, letterSpacing: '0.15em', color: '#fff' }}>{marker}</div>
      </div>
    </div>
  );
};
