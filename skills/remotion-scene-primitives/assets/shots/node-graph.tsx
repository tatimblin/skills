/**
 * Tilted node graph: typed pills and rounded connectors on a tilted plane drifting past a sweep; nodes fade up as
 * the sweep reaches them, edges draw once both ends are up. Motion lives in node-graph.view.ts (pure); this file
 * only renders it. Needs ../TiltedPlane, ../Slab, ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; the per-node blur sits on each node, never on
 * the plane (a filter there flattens the 3D).
 */
import React from 'react';
import { TiltedPlane } from '../TiltedPlane';
import { useShot } from '../useShotTime';
import { defaults, view, type GNode, type NodeGraphMotion } from './node-graph.view';

export { defaults, seenAt, view, type GNode, type NodeGraphMotion } from './node-graph.view';

export type NodeGraphProps = Partial<NodeGraphMotion> & {
  /** Draws one node; `seen` is 0-1 (it fades and sharpens around it). A type label over a pill by default. */
  renderNode?: (node: GNode, seen: number) => React.ReactNode;
  stroke?: string;
  strokeWidth?: number;
  /** Blur of a node not yet reached, px. */
  blur?: number;
  clock?: number;
  perspective?: number;
};

const defaultNode = (nd: GNode) => (
  <div style={{ fontFamily: "'JetBrains Mono', monospace", textAlign: 'center' }}>
    <div style={{ fontSize: 14, letterSpacing: '0.15em', color: '#8a8f98', marginBottom: 8 }}>{nd.type}</div>
    <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 24, color: '#f2f2f3', padding: '6px 16px', borderRadius: 999, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.35)', background: '#000' }}>{nd.value}</div>
  </div>
);

export const NodeGraph: React.FC<NodeGraphProps> = ({ renderNode = defaultNode, stroke = 'rgba(255,255,255,0.25)', strokeWidth = 1, blur = 10, clock, perspective = 1400, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const p = { ...defaults, ...motion, lead, seconds: motion.seconds ?? seconds };
  const v = view(t, p);
  const layer = new Map(v.layers.map((l) => [l.id, l]));
  const byId = new Map(p.nodes.map((nd) => [nd.id, nd]));
  return (
    <TiltedPlane width={p.width} height={p.height} from={v.pose} perspective={perspective}>
      <svg width={p.width} height={p.height} style={{ position: 'absolute' }}>
        {p.edges.map(([a, b]) => {
          const [na, nb] = [byId.get(a), byId.get(b)];
          const e = layer.get(`${a}-${b}`);
          if (!na || !nb || !e) return null;
          const mx = (na.x + nb.x) / 2;
          const d = `M ${na.x} ${na.y} H ${mx - 12} Q ${mx} ${na.y} ${mx} ${na.y + Math.sign(nb.y - na.y) * 12} V ${nb.y} H ${nb.x}`;
          return <path key={`${a}-${b}`} d={d} pathLength={1} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeDasharray="1 1" strokeDashoffset={1 - (e.opacity ?? 0)} />;
        })}
      </svg>
      {p.nodes.map((nd) => {
        const o = layer.get(nd.id)?.opacity ?? 1;
        const seen = (o - 0.3) / 0.7;
        return (
          <div key={nd.id} style={{ position: 'absolute', left: nd.x, top: nd.y, translate: '-50% -50%', opacity: o, filter: seen < 1 ? `blur(${(1 - seen) * blur}px)` : undefined }}>
            {renderNode(nd, seen)}
          </div>
        );
      })}
    </TiltedPlane>
  );
};
