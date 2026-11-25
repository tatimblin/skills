# Tilted node graph

![Tilted node graph: start, middle, end](img/node-graph.webp)

*Guide.* Blue: node pills, sharpening as the drift brings them into the band. Red: connectors drawing between them. Yellow: types and values.

Diagrams & abstract

**Looks like.** The data model as a graph: entity cards and typed node pills (a small mono-caps type label like
`TEAM` or `PROJECT` above an outlined pill holding the value) joined by thin connectors with rounded corners. It
overflows the frame in every direction on a strongly tilted plane that drifts diagonally past a narrow focus
band; nodes fade up as they reach the band, far nodes stay blurred and dim.

**Use when.** What the AI "knows", how entities relate, intelligence and relationship features.

| Parameter | Default | Range and notes |
|---|---|---|
| plane | rotateX 35°, rotateY -15°, rotateZ -10° | |
| drift | lower-left → upper-right, 6-8 s | plus a 5% push |
| nodes visible | 8-15 | dense |
| far nodes | blur 10 px, opacity 0.3 | |
| edges | 1 px `rgba(255,255,255,.25)`, rounded elbows | draw on as their nodes appear |
| colour | monochrome; tiny dots on pills only | |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export type GNode = { id: string; type: string; value: string; x: number; y: number };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Nodes appear as the drift brings them near the band (their x + y order); edges draw once both ends are up. */
export const NodeGraph: React.FC<{ nodes: GNode[]; edges: [string, string][]; seconds?: number }> = ({ nodes, edges, seconds = 7 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = interpolate(frame, [0, seconds * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.45, 0, 0.2, 1) });
  const sweep = 400 + t * 1600; // the band's position along x + y on the plane
  const seen = (n: GNode) => interpolate(sweep - (n.x + n.y), [-200, 0], [0, 1], clamp);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return (
    <AbsoluteFill style={{ background: '#000', perspective: 1400 }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', width: 2000, height: 1400, transformOrigin: '0 0', transform: `scale(${1 + 0.05 * t}) rotateX(35deg) rotateY(-15deg) rotateZ(-10deg) translate(${-600 - t * 700}px, ${-900 + t * 300}px)` }}>
        <svg width={2000} height={1400} style={{ position: 'absolute' }}>
          {edges.map(([a, b]) => {
            const na = byId.get(a);
            const nb = byId.get(b);
            if (!na || !nb) return null;
            const p = Math.min(seen(na), seen(nb));
            const mx = (na.x + nb.x) / 2;
            return <path key={`${a}-${b}`} d={`M ${na.x} ${na.y} H ${mx - 12} Q ${mx} ${na.y} ${mx} ${na.y + Math.sign(nb.y - na.y) * 12} V ${nb.y} H ${nb.x}`} pathLength={1} fill="none" stroke="rgba(255,255,255,0.25)" strokeDasharray="1 1" strokeDashoffset={1 - p} />;
          })}
        </svg>
        {nodes.map((n) => {
          const p = seen(n);
          return (
            <div key={n.id} style={{ position: 'absolute', left: n.x, top: n.y, translate: '-50% -50%', opacity: 0.3 + 0.7 * p, filter: `blur(${(1 - p) * 10}px)`, fontFamily: "'JetBrains Mono', monospace", textAlign: 'center' }}>
              <div style={{ fontSize: 14, letterSpacing: '0.15em', color: '#8a8f98', marginBottom: 8 }}>{n.type}</div>
              <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 24, color: '#f2f2f3', padding: '6px 16px', borderRadius: 999, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.35)', background: '#000' }}>{n.value}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
```

Layer a [focus band](depth-of-field.md) over it for the lens look; the per-node blur already reads as depth.

**Variations.** Swap pills for whole entity cards at the centre; light one path through the graph (edges along it
brighten to 80% in sequence) to show a specific inference.

**Pairs with.** [depth-of-field](depth-of-field.md), [depth-dolly](depth-dolly.md), [menu-pop](menu-pop.md)
(explain-why).

**Seen in.** [Product Intelligence @ 0:09-0:16](https://www.youtube.com/watch?v=rGvQ_rnCmyc&t=9s).