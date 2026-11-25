# Whip (blur-whip re-angle, whip pan)

![Whip: start, middle, end](img/whip.webp)

*Guide.* Blue: the dial. Red: a bead on its rim, to follow the swing from the wide view to the close, steep one.

Transitions

**Looks like.** A fast camera swing with heavy motion blur that jumps from one view of the same object to a much
closer, steeper one, without a cut. Mid-whip only a bright rim or edge reads, a hot arc in a corner, and it
brightens like a glint. The flat variant is a whip pan: a 0.3 s lateral slide between two columns of a board.

**Use when.** Switching acts within one metaphor (triggers → actions on the same dial); jumping laterally on a
board while keeping continuity. At most once per film.

| Parameter | Default | Range and notes |
|---|---|---|
| length | 0.8 s | 0.6-1 s re-angle; 0.3 s pan |
| curve | `Easing.inOut(Easing.exp)` | strong |
| re-angle | rotateX 62 → 70°, rotateZ 0 → -25°, scale 1 → 1.8 | |
| blur | `sin(p·π) × 14 px` | peaks mid-move, 0 at both ends |
| glint | brightness 1 → 1.6 → 1 | |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Swings the stage from pose A to pose B starting at `at` seconds. Children are centred on the stage plane. */
export const WhipReangle: React.FC<{ children: React.ReactNode; at?: number; seconds?: number }> = ({ children, at = 0.5, seconds = 0.8 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame, [at * fps, (at + seconds) * fps], [0, 1], { ...clamp, easing: Easing.inOut(Easing.exp) });
  const smear = Math.sin(p * Math.PI);
  const stage = (offset: number) => (
    // A zero-size anchor at frame centre: the rotating plane is only as big as its content. A frame-sized plane
    // tilted 70° and scaled 1.8× crosses the camera (z > perspective) and Chrome drops the whole layer.
    <div style={{ position: 'absolute', left: '50%', top: '50%', transform: `rotateX(${62 + 8 * p}deg) rotateZ(${-25 * p + offset}deg) scale(${1 + 0.8 * p})` }}>
      <div style={{ translate: '-50% -50%', width: 'max-content' }}>{children}</div>
    </div>
  );
  return (
    // The black ground sits outside the blur: a blurred full-frame fill pulls transparency in at the edges.
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ perspective: 900, filter: `blur(${smear * 14}px) brightness(${1 + smear * 0.6})` }}>
        {stage(0)}
        {/* Fake directional blur: faint copies trailing along the swing, only while it moves. */}
        {smear > 0.05 ? [1, 2, 3].map((k) => <AbsoluteFill key={k} style={{ opacity: 0.25 / k, perspective: 900 }}>{stage(k * 3 * smear)}</AbsoluteFill>) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
```

The trailing copies triple the render cost for those few frames only. For true motion blur, wrap the moving scene
in `@remotion/motion-blur` instead (it re-renders sub-frames).

**Variations.**
- *Whip pan:* `translate: ${interpolate(frame, [a, a + 9], [0, -width], {easing: Easing.inOut(Easing.exp)})}px 0px`
  on a board wider than the frame, with an SVG `feGaussianBlur stdDeviation="20 0"` keyed to the speed.
- *Side swap:* a quick mirror of the angle (rotateZ +25 → -25) between two labels on the same ring.

**Pairs with.** [dial-carousel](dial-carousel.md), [orbit-ring](orbit-ring.md), [tilted-plane](tilted-plane.md).

**Seen in.** [Loops updates @ 0:07](https://www.youtube.com/watch?v=eQirSQ6Vpkw&t=7s) (dial → rim), [0:13](https://www.youtube.com/watch?v=eQirSQ6Vpkw&t=13s) (side swap) ·
[Cursor cloud agents for Linear @ 0:12-0:14](https://www.youtube.com/watch?v=1h_KVdzL7jE&t=12s) (pan).