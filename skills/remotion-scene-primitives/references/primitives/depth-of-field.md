# Depth of field (focus band)

![Depth of field: start, middle, end](img/depth-of-field.webp)

*Guide.* Red: the edges of the sharp band, racking from one row to another. Blue: the row it lands on. Yellow: text; outside the band, blurred and dimmed.

Camera & planes · kit: `assets/DepthOfField.tsx`

**Looks like.** Only a horizontal band of the frame is sharp; above and below, the scene melts into a soft,
darker blur, as if shot with a long lens. On a tilted plane the band is where the sheet crosses the focal
distance; face-on it isolates one row. Racking the band moves the viewer's eye without a cursor.

**Use when.** Every tilted UI shot (2026 default), feeds that grow, and any frame with more text than the viewer
should read.

| Parameter | Default | Range and notes |
|---|---|---|
| band centre | 50% | 40-65%; the newest row usually sits at 55-65% |
| band (sharp) | 16% of height | 10-35% |
| feather | 12% | each side; under 6% the edge shows as a line |
| blur outside | 7 px at 1080p | 4-14 px; scale with output height |
| dim outside | brightness 0.55 | 0.4-0.8; sinks the blur into black |
| rack | 0.6-1 s | `bezier(0.65, 0, 0.35, 1)` between two band centres |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Renders `children` twice: blurred everywhere, sharp inside a band that racks from `fromAt` to `toAt`. */
export const FocusBand: React.FC<{ children: React.ReactNode; fromAt?: number; toAt?: number; rackAt?: number; blur?: number }> = ({
  children, fromAt = 50, toAt = fromAt, rackAt = 1, blur = 7,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = interpolate(frame, [rackAt * fps, (rackAt + 0.8) * fps], [fromAt, toAt], {
    ...clamp,
    easing: Easing.bezier(0.65, 0, 0.35, 1),
  });
  const band = 8; // half the sharp band, %
  const feather = 12;
  const mask = `linear-gradient(to bottom, transparent ${at - band - feather}%, black ${at - band}%, black ${at + band}%, transparent ${at + band + feather}%)`;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ filter: `blur(${blur}px) brightness(0.55)` }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ maskImage: mask, WebkitMaskImage: mask }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 55% at 50% 50%, transparent 30%, #000 100%)' }} />
    </AbsoluteFill>
  );
};
```

Wrap the whole tilted shot: `<FocusBand><TiltedShot …/></FocusBand>`. The children must be a pure function of
the frame, since both copies have to match pixel for pixel. The band's filter and mask sit above the plane's
perspective, so panels inside keep their 3D thickness; a filter or mask anywhere below it would flatten them.

**Variations.**
- *Vertical band:* `to right` gradient for a plane that recedes sideways (rotateY-dominant shots).
- *Blur by depth:* in a z-stack or dolly, skip the mask and give each layer
  `blur(|z - focusZ| / 80 px)`; rack by animating `focusZ`.
- *Face-on falloff:* one sharp row, the rows below at `blur(i * 2.5px)` and `opacity 1 - i * 0.3`. See
  [dim-the-rest](dim-the-rest.md).
- *Glow in focus:* add `text-shadow: 0 0 18px rgba(255,255,255,.25)` to the sharp copy only.

**Cost.** Two full renders plus a large blur per frame: roughly 2-3× the scene alone. Keep blur radii small, use
one band per frame, and never nest two bands.

**Pairs with.** [tilted-plane](tilted-plane.md), [focus-follow](focus-follow.md), [phone-macro](phone-macro.md),
[node-graph](node-graph.md).

**Seen in.** [Multi-agent workflow with Sentry and Cursor @ 0:00-0:31](https://www.youtube.com/watch?v=1xK4y43b01E&t=0s) (a one-take, the band follows the feed) ·
[GitHub Copilot agent for Linear @ 0:00-0:09](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=0s) ·
[Product Intelligence @ 0:09-0:16](https://www.youtube.com/watch?v=rGvQ_rnCmyc&t=9s) ·
[Coding Sessions on mobile @ 0:00-0:17](https://www.youtube.com/watch?v=QGeI2cI-S-g&t=0s) ·
[Introducing Linear Diffs @ 0:09-0:12](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=9s), [0:39-0:44](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=39s) ·
[Loops in Linear @ 0:12-0:17](https://www.youtube.com/watch?v=_gBF27M7NHI&t=12s) (rack between stacked rings).