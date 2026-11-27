/**
 * Tilted node graph, the motion. Pure (no Remotion, no React): node-graph.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Everything runs on the shot clock `t` (seconds, frame 0 = `lead`). The camera drifts linearly and unclamped
 *   from `from` (t = 0) to `to` (the last frame): never the old ease from rest at frame 0.
 * - A sweep (the band's position along x + y on the plane) runs at one constant speed with the camera; a node
 *   fades up as the sweep reaches it and an edge draws once both its ends are up. With the defaults one node is
 *   mid-fade at the cut.
 * - Nodes and edges are reveals (an edge's `opacity` is how much is drawn): they arrive once and rest.
 */
import type { Layer, View } from '../audit';
import { mixPose, ramp, type Pose } from '../path';

export type GNode = { id: string; type: string; value: string; x: number; y: number };

export type NodeGraphMotion = {
  nodes: GNode[];
  edges: [string, string][];
  /** Camera at t = 0 and on the last frame. */
  from: Pose;
  to: Pose;
  /** The sweep along x + y (plane px) at t = 0 and on the last frame, and the ramp a node fades up over. */
  sweep: [number, number];
  soft: number;
  /** The plane's size, px. */
  width: number;
  height: number;
  seconds: number;
  lead: number;
};

const n = (id: string, type: string, value: string, x: number, y: number): GNode => ({ id, type, value, x, y });

export const defaults: NodeGraphMotion = {
  nodes: [
    n('a', 'TEAM', 'Platform', 300, 300),
    n('b', 'PROJECT', 'Search v2', 700, 180),
    n('c', 'ISSUE', 'Index lag', 620, 560),
    n('d', 'CUSTOMER', 'Acme', 1100, 380),
    n('e', 'CYCLE', 'Cycle 42', 1000, 780),
    n('f', 'RELEASE', '1.8', 1500, 240),
    n('g', 'PROJECT', 'Ranking', 1450, 640),
    n('h', 'TEAM', 'Infra', 1850, 480),
    n('i', 'ISSUE', 'Cold start', 1800, 900),
    n('j', 'DOC', 'Design', 2200, 700),
  ],
  edges: [['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'e'], ['d', 'f'], ['d', 'g'], ['e', 'g'], ['g', 'h'], ['g', 'i'], ['h', 'j']],
  from: { x: 800, y: 500, zoom: 0.92, tilt: 35, turn: -10, yaw: -15 },
  to: { x: 1500, y: 600, zoom: 0.97, tilt: 35, turn: -10, yaw: -15 },
  sweep: [700, 3200],
  soft: 200,
  width: 2500,
  height: 1200,
  seconds: 5,
  lead: 1,
};

/** How far node `nd` has faded up (0-1) at shot-clock `t`. */
export const seenAt = (t: number, nd: GNode, p: Pick<NodeGraphMotion, 'sweep' | 'soft' | 'seconds' | 'lead'>): number => {
  const sweep = p.sweep[0] + ((p.sweep[1] - p.sweep[0]) * t) / (p.seconds + p.lead);
  return ramp(sweep - (nd.x + nd.y), -p.soft, 0);
};

export function view(t: number, props: Partial<NodeGraphMotion> = {}): View {
  const p = { ...defaults, ...props };
  const byId = new Map(p.nodes.map((nd) => [nd.id, nd]));
  const nodes: Layer[] = p.nodes.map((nd) => ({ id: nd.id, x: nd.x, y: nd.y, opacity: 0.3 + 0.7 * seenAt(t, nd, p), kind: 'reveal' }));
  const edges: Layer[] = p.edges.flatMap(([a, b]) => {
    const [na, nb] = [byId.get(a), byId.get(b)];
    if (!na || !nb) return [];
    return [{ id: `${a}-${b}`, x: na.x, y: na.y, opacity: Math.min(seenAt(t, na, p), seenAt(t, nb, p)), kind: 'reveal' as const }];
  });
  const k = t / (p.seconds + p.lead);
  return { pose: mixPose(p.from, p.to, k), layers: [...nodes, ...edges] };
}
