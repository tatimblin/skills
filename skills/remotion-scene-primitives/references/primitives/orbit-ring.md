# Orbit ring with a comet

![Orbit ring with a comet: start, middle, end](img/orbit-ring.webp)

*Guide.* Blue: the ring. Red: the comet running from step to step. Yellow: step labels, brightening as the comet arrives.

Diagrams & abstract · kit: `assets/SelfDrawingPath.tsx` (`Comet`)

**Looks like.** A thin white ring lies back in 3D like an orbit, with a tick-mark track and a dotted inner ring.
Labelled steps sit around it in wide-tracked monospace caps. A bright comet (white head, glow, fading tail) runs
from step to step, and each label brightens as the comet reaches it. The camera rides along the ring at close
range, so only an arc shows; an occasional pull-back reveals the whole loop. Pure greyscale on black.

**Use when.** An automation, a cycle, a pipeline: any feature whose truth is "this, then this, then back".
The 2026 replacement for UI when the feature has no screen worth showing.

| Parameter | Default | Range and notes |
|---|---|---|
| plane | rotateX 62°, rotateZ -15° | rotateX 55-70°, rotateZ -10 to -30° |
| comet | one step per 1.8 s | ease-in-out between steps; tail 20% of the ring |
| labels | mono caps, 0.15em tracking, 50% → 100% when active | inline inverted chips (`•BUG`) |
| camera | zoom 1.6 riding the head | pull back to 0.7 over 2 s for the wide |
| ground | black + soft radial lift at top centre | vignette |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const R = 700;
const C = 800; // svg centre; the svg is 1600 × 1600
const RING = `M ${C} ${C - R} a ${R} ${R} 0 1 1 0 ${2 * R} a ${R} ${R} 0 1 1 0 ${-2 * R}`; // starts at the top, clockwise
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const at = (f: number): [number, number] => [C + R * Math.sin(f * 2 * Math.PI), C - R * Math.cos(f * 2 * Math.PI)];

/** Steps evenly round the ring; the comet reaches step i at i * every seconds and the camera rides with it. */
export const OrbitRing: React.FC<{ steps: string[]; every?: number; zoom?: number }> = ({ steps, every = 1.8, zoom = 1.6 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const keys = steps.map((_, i) => i * every * fps);
  const head = steps.length > 1 ? interpolate(frame, keys, steps.map((_, i) => i / steps.length), { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) }) : 0;
  const [cx, cy] = at(head);
  const tail = 0.2;
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 60% 40% at 50% 0%, #15161a, #000 70%)', perspective: 1400 }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', width: 2 * C, height: 2 * C, transformOrigin: '0 0', transform: `scale(${zoom}) rotateX(62deg) rotateZ(-15deg) translate(${-cx}px, ${-cy}px)` }}>
        <svg width={2 * C} height={2 * C} style={{ overflow: 'visible' }}>
          <path d={RING} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={1.5} />
          <circle cx={C} cy={C} r={R - 60} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={2} strokeDasharray="1 9" />
          {Array.from({ length: 180 }, (_, i) => {
            const [x1, y1] = at(i / 180);
            return <line key={i} x1={x1} y1={y1} x2={C + (x1 - C) * 0.96} y2={C + (y1 - C) * 0.96} stroke="rgba(255,255,255,0.15)" strokeWidth={1} />;
          })}
          <g style={{ filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.9))' }}>
            {Array.from({ length: 8 }, (_, k) => {
              const len = (tail * (8 - k)) / 8;
              return <path key={k} d={RING} pathLength={1} fill="none" stroke="#fff" strokeOpacity={(k + 1) / 8} strokeWidth={2.5} strokeLinecap="round" strokeDasharray={`${len} ${1 - len}`} strokeDashoffset={-(head - len)} />;
            })}
          </g>
        </svg>
        {steps.map((s, i) => {
          const [x, y] = at(i / steps.length);
          const near = Math.max(0, 1 - Math.abs(head - i / steps.length) * steps.length * 1.5);
          return (
            <div key={s} style={{ position: 'absolute', left: x + 24, top: y - 14, whiteSpace: 'nowrap', fontFamily: "'JetBrains Mono', monospace", fontSize: 26, letterSpacing: '0.15em', color: '#fff', opacity: 0.5 + 0.5 * near }}>
              {s}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
```

Wrap it in a [focus band](depth-of-field.md) at 50% so the far side of the ring softens. Labels lie on the plane
and foreshorten (reading almost italic); to keep them upright, counter-rotate each with `rotateZ(15deg)
rotateX(-62deg)` and `transform-style: preserve-3d` on the plane.

**Variations.**
- *Stacked loops:* several rings at `translateZ(-400px)` steps (see [depth-stack](depth-stack.md)); rack focus
  from one to the next and crane down between them.
- *Full-loop wide:* pull back (zoom 1.6 → 0.7, 2 s ease-in-out), let the comet complete the loop, dim the ring to
  30%, then cut.
- *Collapse to the glyph:* scale the ring group to 0.1 with growing blur, cross to the feature's icon drawn with
  [self-drawing-path](self-drawing-path.md), then the [end card](end-card.md).

**Pairs with.** [dial-carousel](dial-carousel.md), [depth-stack](depth-stack.md), [whip](whip.md), [end-card](end-card.md).

**Seen in.** [Loops in Linear @ 0:00-0:26](https://www.youtube.com/watch?v=_gBF27M7NHI&t=0s) (Jul 2026: macro rides, a wide at 9-11 s, stacked rings 12-17 s, pull-back 24-26 s, collapse to glyph 27-29 s) ·
[Loops updates @ 0:08-0:20](https://www.youtube.com/watch?v=eQirSQ6Vpkw&t=8s) (comet arriving at a bead, labels swapping on arrival).