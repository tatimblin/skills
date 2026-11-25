# Type-only list scroll

![Type-only list scroll: start, middle, end](img/list-scroll.webp)

*Guide.* Blue: item chips; yellow: names. Red: one item, to follow the steady scroll up through the edge fades.

Reveals & streams

**Looks like.** A column of names with small tinted icon chips and no app chrome scrolls steadily up a black frame;
rows fade out through soft masks at the top and bottom. Groups are separated by a blank row. It reads as scale and
variety, not as UI.

**Use when.** Openers that show "many" (customers, teams, integrations, templates, files); a backdrop for a title.

| Parameter | Default | Range and notes |
|---|---|---|
| row type | 4% of frame height, medium sans | line gap 1.6× |
| speed | 50 px/s at 1080p | 40-60, linear |
| edge fade | 20% top and bottom | `mask-image` |
| column x | 18% of frame width | 10-25%, or centred-left |
| chip | 1.1× text height, rounded square | tinted icon on a darker tint |

```tsx
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

export type Item = { name: string; color: string } | null; // null = a blank row between groups

export const ListScroll: React.FC<{ items: Item[]; speed?: number; loop?: boolean }> = ({ items, speed = 50, loop = true }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const size = height * 0.04;
  const rowH = size * 1.6;
  const total = items.length * rowH;
  const y = (frame / fps) * speed;
  const offset = loop ? y % total : y;
  const mask = 'linear-gradient(to bottom, transparent, black 20%, black 80%, transparent)';
  const list = items.map((it, i) =>
    it ? (
      <div key={i} style={{ height: rowH, display: 'flex', alignItems: 'center', gap: size * 0.5 }}>
        <div style={{ width: size * 1.1, height: size * 1.1, borderRadius: size * 0.28, background: `${it.color}33`, boxShadow: `inset 0 0 0 1.5px ${it.color}` }} />
        <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: size, color: '#f2f2f3' }}>{it.name}</span>
      </div>
    ) : (
      <div key={i} style={{ height: rowH }} />
    ),
  );
  return (
    <AbsoluteFill style={{ background: '#000', maskImage: mask, WebkitMaskImage: mask }}>
      <div style={{ position: 'absolute', left: '18%', top: height * 0.6, translate: `0px ${-offset}px` }}>
        {list}
        {loop ? list.map((row, i) => <React.Fragment key={`b${i}`}>{row}</React.Fragment>) : null}
      </div>
    </AbsoluteFill>
  );
};
```

Rendering the list twice and wrapping the offset by its height makes the loop seamless. Chip colours here are
hex (`#3fb6a8`) so `${color}33` appends an alpha.

**Variations.** Rows arrive dim then brighten as they pass the middle (opacity from distance to centre); the list
turns into a hierarchy in place with [self-drawing-path](self-drawing-path.md) tree connectors.

**Pairs with.** [self-drawing-path](self-drawing-path.md), [title-card](title-card.md).

**Seen in.** [Introducing Sub-teams @ 0:01-0:09](https://www.youtube.com/watch?v=nHYpVg3SAPk&t=1s), [0:13-0:27](https://www.youtube.com/watch?v=nHYpVg3SAPk&t=13s).