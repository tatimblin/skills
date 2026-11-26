# Lift to tagline

![Lift to tagline: start, middle, end](img/lift-to-tagline.webp)

*Guide.* Red: the hero, tilting back and carrying on up and away at a steady speed. Yellow: the tagline fading in beneath.

Transitions

**Looks like.** The last product object, almost face-on, tilts back and carries on up out of the top of the frame
at the speed it already had while a two-line tagline fades in below it. The motion never stops between the product section and
the end card; there is no cut.

**Use when.** Only when a lift is the point. In a teaser the windows should keep their trajectories into the end:
don't settle, tilt back or lift them; see [end-card](end-card.md), *Title over the last shot*. Otherwise, the
bridge from the demo to the end card in a cut-free film.

| Parameter | Default | Range and notes |
|---|---|---|
| lift | 2 s, translateY 0 → -60% of height, linear | the object's existing velocity carried on: no acceleration from rest, no settle before it |
| tilt back | rotateX 5° → 20° | |
| hero fade | opacity 1 → 0 from 0.7 s to 2 s | |
| tagline | opacity 0 → 1 over 0.6 s starting 0.5 s in, rise 8 px | holds ~2 s after the lift |
| type | 2 lines, sentence case, full stop, ~6% of height | weight 400-500 |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** The hero lifts at one speed (it was already moving: match the speed it had in the shot before). */
export const LiftToTagline: React.FC<{ hero: React.ReactNode; tagline: [string, string] }> = ({ hero, tagline }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const lift = frame / (2 * fps); // linear and unclamped: it keeps going until it leaves the frame
  const heroOpacity = interpolate(frame, [0.7 * fps, 2 * fps], [1, 0], clamp);
  const tag = interpolate(frame, [0.5 * fps, 1.1 * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  return (
    <AbsoluteFill style={{ background: '#000', perspective: 1400 }}>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: heroOpacity, transform: `translateY(${-lift * height * 0.6}px) rotateX(${5 + 15 * lift}deg)` }}>
        {hero}
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingTop: height * 0.1 }}>
        <div style={{ opacity: tag, translate: `0px ${(1 - tag) * 8}px`, textAlign: 'center', fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: height * 0.06, lineHeight: 1.2, letterSpacing: '-0.015em', color: '#f2f2f3' }}>
          {tagline[0]}
          <br />
          {tagline[1]}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
```

**Variations.** Drop the tagline and let the hero lift into black, then cut to the [end card](end-card.md); or
lift the whole [card cascade](card-cascade.md)'s last card.

**Pairs with.** [card-cascade](card-cascade.md), [end-card](end-card.md), [title-card](title-card.md).

**Seen in.** [Coding environment updates @ 0:10-0:14](https://www.youtube.com/watch?v=G2GCo77h5is&t=10s).