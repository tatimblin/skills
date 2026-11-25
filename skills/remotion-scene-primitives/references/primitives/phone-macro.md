# Phone macro

![Phone macro: start, middle, end](img/phone-macro.webp)

*Guide.* Vertical frames. Blue and yellow: messages on the phone screen, the camera travelling down it in a focus band. Red: glass controls popping in. Grey: bezel.

Devices & integrations

**Looks like.** The phone is never shown whole. The camera hovers over the screen at a steep tilt with a narrow
focus band; a rounded screen corner and a sliver of bezel at the frame edge are the only device cues. It travels
down the screen (header → composer → status → reply), then flips angle for the payoff. Typing uses the system
keyboard with enlarged key popups. The redesign variant shoots the phone like a product: low-angle rim-lit edge,
floating glass controls popping into place with spring overshoot.

**Use when.** Mobile apps and mobile features (the 2026 way); visual redesigns where the UI itself is the reveal.

| Parameter | Default | Range and notes |
|---|---|---|
| screen | 390 × 844 px native, scaled 2.8× | 2.5-3× |
| plane | rotateX 30°, rotateY -15°, rotateZ -10° | payoff flips to +10°, +10° |
| travel | down the screen over 3.5 s | |
| key popup | 5 frames per key, bubble 1.6× the key | |
| glass pop | spring `{damping: 12, stiffness: 180}`, scale 0.6 → 1 | stagger 0.5 s |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** A phone screen as a tilted plane; the camera travels from `fromY` to `toY` (screen px) over the shot. */
export const PhoneMacro: React.FC<{ screen: React.ReactNode; fromY?: number; toY?: number; zoom?: number }> = ({ screen, fromY = 120, toY = 640, zoom = 2.8 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(frame, [0, durationInFrames], [0, 1], { ...clamp, easing: Easing.bezier(0.45, 0, 0.2, 1) });
  const y = fromY + (toY - fromY) * t;
  return (
    <AbsoluteFill style={{ background: '#000', perspective: 1400 }}>
      <div
        style={{
          position: 'absolute', left: '50%', top: '50%', width: 390, height: 844, transformOrigin: '0 0',
          transform: `scale(${zoom}) rotateX(30deg) rotateY(-15deg) rotateZ(-10deg) translate(-195px, ${-y}px)`,
          borderRadius: 55, overflow: 'hidden', background: '#0b0c0d',
          boxShadow: '0 0 0 6px #1a1a1c, 0 0 0 7px rgba(255,255,255,0.12)',
        }}
      >
        {screen}
      </div>
    </AbsoluteFill>
  );
};

/** A floating glass control that pops in at `at` seconds with a little overshoot. */
export const GlassPop: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - at * fps, fps, config: { damping: 12, stiffness: 180 } });
  return (
    <div
      style={{
        scale: 0.6 + 0.4 * p, opacity: Math.min(1, p * 2), padding: '10px 18px', borderRadius: 999,
        background: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(20px)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2), 0 0 0 1px rgba(255,255,255,0.08)',
      }}
    >
      {children}
    </div>
  );
};
```

Wrap `PhoneMacro` in a [focus band](depth-of-field.md). `backdrop-filter` is expensive in renders; keep glass
elements few and small, or fake the frost with a slightly lighter fill.

**Variations.**
- *Key popups:* for each typed character, a rounded bubble with the letter appears above its key for 5 frames;
  drive it from the same frame array as the typed text.
- *Face-on mockup (2025, light films):* the whole phone at 50% of frame height (the kit's `assets/PhoneFrame.tsx`:
  bezel, island, rim and a slab), drifting 15% of frame width over 2 s; content swaps by crossfade.

**Pairs with.** [depth-of-field](depth-of-field.md), [prompt-type-send](prompt-type-send.md), [agent-status](agent-status.md).

**Seen in.** [Coding Sessions on mobile @ 0:00-0:17](https://www.youtube.com/watch?v=QGeI2cI-S-g&t=0s) (Jul 2026) ·
[Mobile app redesign @ 0:00-0:11](https://www.youtube.com/watch?v=9IsOcWesym8&t=0s) (glass pops) ·
[Introducing Pulse @ 0:31-0:35](https://www.youtube.com/watch?v=mcWS9yiGzog&t=31s) (face-on mockup).