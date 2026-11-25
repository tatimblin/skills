# Self-drawing paths (trees, flows, outlines)

![Self-drawing paths: start, middle, end](img/self-drawing-path.webp)

*Guide.* Blue: the parent. Red: the stem and the elbows drawing themselves to each child. Yellow: rows.

Diagrams & abstract · kit: `assets/SelfDrawingPath.tsx`

**Looks like.** Thin light-grey lines draw themselves between things. A flat list turns into a hierarchy: children
slide right, a stem draws down from the parent's icon, and rounded L-elbows draw out to each child. Or a
flowchart inside a generated document appears node by node, connectors drawing between them. Or a window
outline traces itself before its contents fade in.

**Use when.** Hierarchy and nesting, dependencies, a plan an agent produced, any "these are connected" beat.

| Parameter | Default | Range and notes |
|---|---|---|
| line | 1.5 px, `#8a8a8a` at 70% | white hairline for abstract films |
| children slide | 20 px right, 0.4 s ease-out | first |
| stem | 0.8 s ease-in-out | 0.6-1 s |
| elbows | 0.2 s each, 0.12 s stagger | radius 10 px |
| nodes (flow) | fade + scale 0.96 → 1, 0.5 s stagger | |

```tsx
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.bezier(0.65, 0, 0.35, 1);

/** A parent row and its child `items`: the items indent, then the stem and each elbow draw. Seconds from start. */
export const TreeBuild: React.FC<{ parent: string; items: string[]; start?: number; rowH?: number }> = ({ parent, items, start = 0.3, rowH = 64 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = (t: number) => (start + t) * fps;
  const slide = interpolate(frame, [s(0), s(0.4)], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const stem = interpolate(frame, [s(0.4), s(1.2)], [0, 1], { ...clamp, easing: ease });
  const x = 22; // the parent icon's centre
  const r = 10;
  const lastY = items.length * rowH + rowH / 2;
  return (
    <div style={{ position: 'relative', fontFamily: "'Inter', sans-serif", fontSize: 30, fontWeight: 500, color: '#f2f2f3' }}>
      <svg width={120} height={lastY + rowH} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <path d={`M ${x} ${rowH * 0.8} V ${lastY - r}`} pathLength={1} fill="none" stroke="rgba(138,138,138,0.7)" strokeWidth={1.5} strokeDasharray="1 1" strokeDashoffset={1 - stem} />
        {items.map((_, i) => {
          const y = (i + 1) * rowH + rowH / 2;
          const p = interpolate(frame, [s(1.0 + i * 0.12), s(1.2 + i * 0.12)], [0, 1], { ...clamp, easing: ease });
          return <path key={i} d={`M ${x} ${y - r} Q ${x} ${y} ${x + r} ${y} H ${x + 40}`} pathLength={1} fill="none" stroke="rgba(138,138,138,0.7)" strokeWidth={1.5} strokeDasharray="1 1" strokeDashoffset={1 - p} />;
        })}
      </svg>
      <div style={{ height: rowH, display: 'flex', alignItems: 'center', paddingLeft: 52 }}>{parent}</div>
      {items.map((c) => (
        <div key={c} style={{ height: rowH, display: 'flex', alignItems: 'center', paddingLeft: 52, translate: `${slide * 20}px 0px` }}>
          {c}
        </div>
      ))}
    </div>
  );
};
```

`pathLength={1}` normalises every path, so `strokeDasharray="1 1"` with `strokeDashoffset={1 - p}` draws any
shape without measuring it.

**Variations.**
- *Flow in a document:* dark rounded node boxes down a column on a steep plane (rotateX 50-55°, rotateZ -15°);
  each node fades/scales in, then the connector to the next draws.
- *Outline first:* a window or card drawn as a stroked `rect` (0.5 s), contents fading in after; with a
  `drop-shadow(0 0 6px #fff)` bloom it becomes the retro glowing-wireframe look.
- *Glyph:* the feature's icon traced as the film's last diagram beat, before the [end card](end-card.md).

**Pairs with.** [list-scroll](list-scroll.md), [node-graph](node-graph.md), [tilted-plane](tilted-plane.md).

**Seen in.** [Introducing Sub-teams @ 0:09-0:12](https://www.youtube.com/watch?v=nHYpVg3SAPk&t=9s), [0:13-0:27](https://www.youtube.com/watch?v=nHYpVg3SAPk&t=13s), [0:55-0:58](https://www.youtube.com/watch?v=nHYpVg3SAPk&t=55s) (tree) ·
[Introducing Linear Agent @ 0:30-0:35](https://www.youtube.com/watch?v=mRql2VJ99gM&t=30s) (flow in a PRD) ·
[OpenAI Codex agent @ 0:00-0:20](https://www.youtube.com/watch?v=JlhQD6GHT3g&t=0s) (outline-drawn windows) ·
[Loops in Linear @ 0:27-0:29](https://www.youtube.com/watch?v=_gBF27M7NHI&t=27s) (glyph).