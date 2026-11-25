# Instrument dial with a label carousel

![Instrument dial with a label carousel: start, middle, end](img/dial-carousel.webp)

*Guide.* Blue: the dial and its bead. Red: the readout that swaps, and one tick so the detent turn shows. Yellow: the caption lying on the dial.

Diagrams & abstract

**Looks like.** A huge ring with radial ticks seen from a low angle, so only its top arc shows, spanning the frame
like a horizon. One glowing bead sits on the rim at dead centre. Above it, a big monospace readout swaps every
second and a half to list examples; below it, a small caption lies on the dial plane. Between labels the dial
clicks round a few degrees like a detent, so ticks pass under the bead.

**Use when.** Listing many inputs of an abstract feature (triggers, events, integrations): "it listens for all of
these".

| Parameter | Default | Range and notes |
|---|---|---|
| ring | 2400 px diameter, centre 1200 px below frame centre | much larger than the frame |
| plane | rotateX 62° | 60-65° |
| label swap | every 1.5 s, 0.15 s crossfade | 1-2 s |
| detent | 4° per step, 0.5 s ease-in-out | |
| bead | 8 px white, `box-shadow 0 0 8px #fff` | |
| readout | mono caps, 4% of height, 0.12em | caption 1.2%, 0.3em, grey |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const DialCarousel: React.FC<{ labels: string[]; caption: string; every?: number }> = ({ labels, caption, every = 1.5 }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const step = Math.min(labels.length - 1, Math.floor(frame / (every * fps)));
  const local = frame - step * every * fps;
  // Each new label clicks the dial one detent (4°) round; the first label starts at rest.
  const settle = step === 0 ? 0 : interpolate(local, [0, 0.5 * fps], [-1, 0], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const turn = (step + settle) * 4;
  const fade = step === 0 ? 1 : interpolate(local, [0, 0.15 * fps], [0, 1], clamp);
  const push = interpolate(frame, [0, labels.length * every * fps], [1, 1.05]);
  // Fade the arc out towards the sides and the bottom, in screen space.
  const mask = 'radial-gradient(ellipse 55% 60% at 50% 55%, black 35%, transparent 100%)';
  return (
    <AbsoluteFill style={{ background: '#000', perspective: 900, overflow: 'hidden' }}>
      <AbsoluteFill style={{ scale: push, maskImage: mask, WebkitMaskImage: mask }}>
        {/* Only the ring's top 700 px exist, as a plane pinned at the bead: its top-left corner sits at the bead
            and translate(-1200px) moves the ring's top point there, so the arc falls away towards the viewer. */}
        <div style={{ position: 'absolute', left: '50%', top: '55%', width: 2400, height: 700, overflow: 'hidden', transformOrigin: '0 0', transform: 'rotateX(62deg) translate(-1200px, 0px)' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 2400, height: 2400, borderRadius: '50%', boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.35)', rotate: `${turn}deg` }}>
            {Array.from({ length: 180 }, (_, i) => (
              <div key={i} style={{ position: 'absolute', left: 1200, top: 0, width: 1.5, height: i % 5 === 0 ? 56 : 32, background: 'rgba(255,255,255,0.45)', transformOrigin: '0 1200px', rotate: `${i * 2}deg` }} />
            ))}
          </div>
          <div style={{ position: 'absolute', left: 1200, top: 90, translate: '-50% 0', fontFamily: "'JetBrains Mono', monospace", fontSize: 22, letterSpacing: '0.3em', color: '#666', whiteSpace: 'nowrap' }}>
            {caption}
          </div>
        </div>
        <div style={{ position: 'absolute', left: '50%', top: '55%', width: 8, height: 8, margin: -4, borderRadius: 4, background: '#fff', boxShadow: '0 0 8px #fff, 0 0 24px rgba(255,255,255,0.6)' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: '33%', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: height * 0.04, letterSpacing: '0.12em', color: '#fff', opacity: fade }}>
          {labels[step]}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
```

Only the top 700 px of the ring are rendered, so no part of the plane swings behind the camera (a CSS plane
that crosses the perspective distance glitches). Raise `perspective` or lower the tilt for a flatter horizon.

**Variations.**
- *Exit with a whip:* swing to a steep close angle on the rim (see [whip](whip.md)) and continue as an
  [orbit ring](orbit-ring.md) where a comet fires the actions.
- *Mask slide-up:* swap a label by sliding the new one up from its baseline inside an `overflow: hidden` box.

**Pairs with.** [whip](whip.md), [orbit-ring](orbit-ring.md), [end-card](end-card.md).

**Seen in.** [Loops updates @ 0:00-0:07](https://www.youtube.com/watch?v=eQirSQ6Vpkw&t=0s) (Sep 2026: four trigger labels on the dial, then a whip into the actions).