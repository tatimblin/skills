# Blur through (and the other cuts)

![Blur through: start, middle, end](img/blur-through.webp)

*Guide.* Blue: shot A, smearing out. Red: shot B, resolving in out of the same blur.

Transitions

**Looks like.** The outgoing shot smears into a heavy blur and fades while the next resolves out of the same blur.
Half a second. The house uses it only into and out of black, between two screens of the same app, and for every
end-card beat. Everything else is a hard cut.

**Use when.** Fading up from black at the start, down to black before the end cards, and between end-card beats.
For shot-to-shot inside a demo, cut hard (see the cut vocabulary below).

| Parameter | Default | Range and notes |
|---|---|---|
| length | 0.45 s | 12-15 frames at 30 fps |
| peak blur | 20 px | 12-20 |
| curve | `bezier(0.65, 0, 0.35, 1)` | |
| fade to black | 0.7 s, then 0.5-1 s of pure black | the beat before the end cards |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Blurs its children in over the first `len` frames and out over the last `len` (either can be off). */
const BlurEdges: React.FC<{ children: React.ReactNode; len: number; enter: boolean; exit: boolean }> = ({ children, len, enter, exit }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const ease = Easing.bezier(0.65, 0, 0.35, 1);
  const a = enter ? interpolate(frame, [0, len], [0, 1], { ...clamp, easing: ease }) : 1;
  const b = exit ? interpolate(frame, [durationInFrames - len, durationInFrames], [1, 0], { ...clamp, easing: ease }) : 1;
  const p = Math.min(a, b);
  return <AbsoluteFill style={{ opacity: p, filter: p < 1 ? `blur(${(1 - p) * 20}px)` : undefined }}>{children}</AbsoluteFill>;
};

/** Two shots overlapping by `overlap` seconds: A blurs out while B resolves in. */
export const BlurThrough: React.FC<{ a: React.ReactNode; b: React.ReactNode; aSeconds: number; bSeconds: number; overlap?: number }> = ({
  a, b, aSeconds, bSeconds, overlap = 0.45,
}) => {
  const { fps } = useVideoConfig();
  const len = Math.round(overlap * fps);
  const aLen = Math.round(aSeconds * fps);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Sequence durationInFrames={aLen} name="A">
        <BlurEdges len={len} enter={false} exit>{a}</BlurEdges>
      </Sequence>
      <Sequence from={aLen - len} durationInFrames={Math.round(bSeconds * fps)} name="B">
        <BlurEdges len={len} enter exit={false}>{b}</BlurEdges>
      </Sequence>
    </AbsoluteFill>
  );
};
```

With `@remotion/transitions` installed, the same look is a custom presentation in a `<TransitionSeries>`
(outgoing `blur(0 → 20px)` + opacity, incoming mirrored).

**The cut vocabulary** (what to use instead, most of the time). A shot lasts as long as its action; cut when the
story moves on.
- *Travel through:* the camera keeps moving past one window to find the next, already in motion
  ([travel-through](travel-through.md)). Try this first.
- *Hard cut on action:* the next shot opens already moving. Changing the crop and the angle on each cut (flip the
  sign of yaw or roll) is the 16:9 launch habit, not a rule. No dissolves between UI shots.
- *Black beat:* 0.5-1 s of pure black between the demo and the end cards.
- *Exposure flip:* a hard cut from the dark world to a bright one (problem → solution, your app → a partner's
  light app) and back. Optionally a 2-frame white flash at 60%.
- *Match cut across apps:* an action in one app (a mention, a link click) cuts straight to its result in the
  other; the data visibly matches and the destination's properties pop in 0.3 s after the cut.

**Pairs with.** [travel-through](travel-through.md), [end-card](end-card.md), [title-card](title-card.md), [whip](whip.md).

**Seen in.** [Introducing Linear For Agents @ 0:19](https://www.youtube.com/watch?v=sbwOQV5zY34&t=19s) ·
[Introducing the Linear Salesforce integration @ 0:10](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=10s) ·
the end cards of every 2026 film ·
[GitHub Copilot agent for Linear @ 0:15](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=15s) and [0:24](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=24s) (exposure flip, match cut) ·
[Linear Agent for Slack @ 0:10-0:11](https://www.youtube.com/watch?v=n30quJeLoYg&t=10s) (match cut) ·
[Trigger Linear Loops from GitHub @ 0:20-0:23](https://www.youtube.com/watch?v=pFrfBKiMCXQ&t=20s) (dim to black, black beat).