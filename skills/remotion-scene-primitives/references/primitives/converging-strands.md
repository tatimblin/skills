# Converging strands

![Converging strands: start, middle, end](img/converging-strands.webp)

*Guide.* Red: the strands drawing in and converging. Blue: the one output line. Yellow: labels and the marker. Grey: the tilted panel and its slab edge.

Diagrams & abstract

**Looks like.** Dozens of thin white curves branch in from the left and converge into one line that ends at a
marker ("LAUNCH v1.5"). Tiny labelled squares (item ids) float near the strand origins and drift a little faster
than the strands, which gives parallax. It all lies on a dark rounded panel with a mono-caps header, tilted back,
with strong depth of field.

**Use when.** Aggregation stories: many inputs becoming one output (work into a release, signals into a
decision, sources into an answer).

| Parameter | Default | Range and notes |
|---|---|---|
| strands | 40 | 20-80, stroke 1 px, `rgba(255,255,255,.35)` |
| draw | 1.2 s per strand, 2 frames stagger | or already drawn and drifting |
| convergence | 72% across, 50% down | right of centre |
| plane | rotateX 30°, rotateY -15°, rotateZ -8° | wide: rotateX 55° |
| label parallax | 1.3× the strand drift | |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';

const W = 1600;
const H = 900;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const ConvergingStrands: React.FC<{ count?: number; labels?: string[]; marker?: string }> = ({ count = 40, labels = [], marker = 'LAUNCH' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cx = W * 0.72;
  const cy = H * 0.5;
  const drift = interpolate(frame, [0, 6 * fps], [0, -60]);
  const strands = Array.from({ length: count }, (_, i) => {
    const y = H * (0.05 + 0.9 * random(`y${i}`));
    const x = W * 0.08 * random(`x${i}`);
    return { x, y, d: `M ${x} ${y} C ${cx * 0.5} ${y}, ${cx * 0.7} ${cy}, ${cx} ${cy} L ${W} ${cy}` };
  });
  return (
    <AbsoluteFill style={{ background: '#000', perspective: 1400 }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', width: W, height: H, margin: `${-H / 2}px 0 0 ${-W / 2}px`, borderRadius: 24, background: '#0d0e10', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.06)', transform: `rotateX(30deg) rotateY(-15deg) rotateZ(-8deg) translateX(${drift}px)` }}>
        <svg width={W} height={H}>
          {strands.map((s, i) => {
            const p = interpolate(frame, [i * 2, i * 2 + 1.2 * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
            return <path key={i} d={s.d} pathLength={1} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />;
          })}
        </svg>
        {labels.map((l, i) => {
          const s = strands[i % strands.length];
          return (
            <div key={l} style={{ position: 'absolute', left: s.x + 12, top: s.y - 22, translate: `${drift * 0.3}px 0px`, display: 'flex', gap: 8, alignItems: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 14, letterSpacing: '0.08em', color: 'rgba(255,255,255,0.7)' }}>
              <span style={{ width: 8, height: 8, border: '1px solid rgba(255,255,255,0.6)' }} />
              {l}
            </div>
          );
        })}
        <div style={{ position: 'absolute', left: cx + 40, top: cy - 40, fontFamily: "'JetBrains Mono', monospace", fontSize: 18, letterSpacing: '0.15em', color: '#fff' }}>{marker}</div>
      </div>
    </AbsoluteFill>
  );
};
```

`random(seed)` keeps the strand field identical on every frame and every render.

**Variations.**
- *Continuous:* no end marker; new strands keep entering (stagger by frame, loop the indices) to show a
  continuous process versus a scheduled one.
- *Variants:* three panels with different headers in a [depth stack](depth-stack.md).
- *Macro:* hard cut to a very close crop of one bundle, rotateZ -10°, heavy DOF.

**Pairs with.** [depth-stack](depth-stack.md), [depth-of-field](depth-of-field.md), [terminal-title](terminal-title.md).

**Seen in.** [Introducing Linear Releases @ 0:00-0:09](https://www.youtube.com/watch?v=6dIwFoQ0eVg&t=0s), [0:16-0:21](https://www.youtube.com/watch?v=6dIwFoQ0eVg&t=16s) (Apr 2026; status chips "● SCHEDULED RELEASE" green and "● CONTINUOUS RELEASE" blue are the only colour).