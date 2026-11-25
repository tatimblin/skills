# Depth dolly (flying through fragments)

![Depth dolly: start, middle, end](img/depth-dolly.webp)

*Guide.* Yellow: floating fragments, blurred by distance from the focal plane as the camera flies in. Blue: node boxes; red: each node as it lights in turn.

Diagrams & abstract

**Looks like.** After a question is sent, the camera moves forward through layered planes of floating fragments:
tiny grey code snippets, identifiers, and flowchart node boxes (1 px grey border, mono caps). Nodes light up in
sequence to suggest the path the reasoning took; the last one flips to a white fill. Blur grows with distance
from the focal plane, and the nearest layers slide out past the lens.

**Use when.** Visualising "how it figured it out" between the prompt and the answer; an abstract interlude.

| Parameter | Default | Range and notes |
|---|---|---|
| layers | 4 at z = 0, -300, -600, -900 px | 3-5 |
| dolly | +400 px over 8 s, linear | slight lateral drift |
| perspective | 900 px | |
| blur | abs(z + camZ - focusZ) / 80 px | |
| node lights | every 0.7 s, border and text 40% → 100% | |

```tsx
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export type Frag = { text: string; x: number; y: number; z: number; node?: boolean };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Fragments at depth z; the camera dollies `travel` px over `seconds`; nodes light in array order. */
export const DepthDolly: React.FC<{ frags: Frag[]; travel?: number; seconds?: number; focusZ?: number }> = ({ frags, travel = 400, seconds = 8, focusZ = -300 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const camZ = interpolate(frame, [0, seconds * fps], [0, travel], clamp);
  const camX = interpolate(frame, [0, seconds * fps], [0, -60], clamp);
  // The order in which nodes light: their position among the node fragments.
  const order = new Map(frags.filter((f) => f.node).map((f, n) => [f, n]));
  return (
    <AbsoluteFill style={{ background: '#000', perspective: 900 }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', transformStyle: 'preserve-3d' }}>
        {frags.map((f, i) => {
          const z = f.z + camZ;
          if (z > 800) return null; // behind the lens
          const n = order.get(f);
          const lit = n === undefined ? 0 : interpolate(frame, [(0.5 + n * 0.7) * fps, (0.7 + n * 0.7) * fps], [0, 1], clamp);
          return (
            <div
              key={i}
              style={{
                position: 'absolute', whiteSpace: 'nowrap', translate: '-50% -50%',
                transform: `translate3d(${f.x + camX}px, ${f.y}px, ${z}px)`,
                // z is already camera-relative, so the blur grows with distance from the focal plane.
                filter: `blur(${Math.abs(z - focusZ) / 80}px)`,
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: f.node ? 22 : 16,
                letterSpacing: f.node ? '0.12em' : 0,
                color: f.node ? `rgba(255,255,255,${0.4 + 0.6 * lit})` : 'rgba(255,255,255,0.35)',
                padding: f.node ? '10px 16px' : 0,
                boxShadow: f.node ? `inset 0 0 0 1px rgba(255,255,255,${0.25 + 0.6 * lit})` : undefined,
              }}
            >
              {f.text}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
```

Keep `filter` on each fragment, not on the `preserve-3d` parent (a parent filter flattens the scene).

**Variations.**
- *Concentric ring field:* thin broken arcs (`strokeDasharray` gaps) centred on black with faint specks, radius
  growing 15% and rotating 0.05°/frame: an abstract opener or a stage backdrop.
- *Final node:* the last node's fill goes white and its text black ("SENT") just before the cut to the answer.

**Pairs with.** [prompt-type-send](prompt-type-send.md), [macro-detail](macro-detail.md) (the hero line answer),
[node-graph](node-graph.md).

**Seen in.** [Introducing Code Intelligence @ 0:09-0:17](https://www.youtube.com/watch?v=eKDf7I0TYpg&t=9s) ·
[Introducing coding sessions @ 0:05-0:25](https://www.youtube.com/watch?v=rZk0QrxPpw8&t=5s) (ring field).