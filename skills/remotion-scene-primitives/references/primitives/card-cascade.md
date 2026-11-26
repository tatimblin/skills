# Exploded card cascade

![Exploded card cascade: start, middle, end](img/card-cascade.webp)

*Guide.* Red: passing cards travelling up and tumbling. Blue: the last card, easing to near face-on. Yellow: the text layer; grey: the chips layer and each card's slab edge.

Camera & planes

**Looks like.** Product cards (one per project, plan, environment or profile) travel up through 3D space one after another,
each tumbling at its own angle. Each card starts split into two or three depth layers (header, body, chips)
that converge as it passes; one and a half to two cards are on screen at once. The last card settles near
face-on and hands off to the tagline (or, in a teaser, keeps travelling: *No settle*, below).

**Use when.** "One of these per X": showing variety plus structure without reading every field.

| Parameter | Default | Range and notes |
|---|---|---|
| card width | 50% of frame | 45-55% |
| travel | y +600 → -700, x +300 → -200 px | constant speed for passing cards |
| per-card angles | rotateY -10 to -30°, rotateX 5-15°, rotateZ 0 to +30° | vary per card |
| explode | layers 60-120 px apart in z → 0 over 2 s | `bezier(0.16, 1, 0.3, 1)` |
| stagger | 2.7 s | about 1 s overlap |
| last card | spring `{damping: 200}` to rotateY -5°, rotateX 5° | no exit |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

type Card = { layers: React.ReactNode[]; ry: number; rz: number };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** `depth` is each card's thickness in px (slices stacked behind it, lit rim to dark back); 0 = paper. */
export const CardCascade: React.FC<{ cards: Card[]; stagger?: number; travel?: number; depth?: number }> = ({ cards, stagger = 2.7, travel = 3.7, depth = 26 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: '#000', perspective: 1400 }}>
      {cards.map((card, i) => {
        const f = frame - i * stagger * fps;
        const last = i === cards.length - 1;
        // Passing cards cross the frame at constant speed; the last one eases to a stop at centre.
        const p = interpolate(f, [0, travel * fps], [0, last ? 0.5 : 1], {
          ...clamp,
          easing: last ? Easing.bezier(0.16, 1, 0.3, 1) : Easing.linear,
        });
        const explode = interpolate(f, [0, 2 * fps], [1, 0], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
        const ry = last ? card.ry + (-5 - card.ry) * p * 2 : card.ry; // the last card turns to near face-on
        if (f < 0) return null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute', left: '50%', top: '50%', width: 860, translate: '-50% -50%',
              transformStyle: 'preserve-3d',
              transform: `translate3d(${300 - p * 500}px, ${600 - p * 1300}px, 0) rotateX(10deg) rotateY(${ry}deg) rotateZ(${card.rz * (1 - p * 0.7)}deg)`,
            }}
          >
            {Array.from({ length: depth }, (_, k) => (
              <div key={`slab${k}`} style={{ position: 'absolute', inset: 0, borderRadius: 24, background: k < 2 ? '#8a8a92' : `hsl(240 4% ${Math.round(34 - (k / Math.max(1, depth - 1)) * 26)}%)`, transform: `translateZ(${-(k + 1)}px)` }} />
            ))}
            {card.layers.map((layer, j) => (
              <div key={j} style={{ position: j === 0 ? 'relative' : 'absolute', inset: j === 0 ? undefined : 0, transform: `translateZ(${explode * (j === 0 ? 0 : 60 * j)}px) translateX(${explode * -30 * j}px)` }}>
                {layer}
              </div>
            ))}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
```

Layer 0 is the card's face (charcoal, 1 px top highlight); later layers are its text and chips, transparent around
them. `depth` stacks 1 px slices behind the face, a bright rim then a body darkening to the back, so each card
reads as a physical card with an edge as it turns, not paper (the kit's version is `assets/Slab.tsx`). The card
div keeps `transform-style: preserve-3d`; a `filter` or `opacity < 1` on it flattens the slab away.

**Variations.**
- *No settle:* the last card keeps travelling and fades under the title instead of easing to face-on
  ([end-card](end-card.md), *Title over the last shot*).
- *Close and far:* add `blur(4-8px)` to a card while it is closest to the lens (early in its pass) and drop farther
  cards to opacity 0.5-0.7 (both flatten the slab, so only on cards too small or too far for the edge to read). Exit into [lift-to-tagline](lift-to-tagline.md).

**Pairs with.** [lift-to-tagline](lift-to-tagline.md), [end-card](end-card.md).

**Seen in.** [Coding environment updates @ 0:00-0:10](https://www.youtube.com/watch?v=G2GCo77h5is&t=0s) (web app → Go backend → data service), the newest example of a cut-free product section.