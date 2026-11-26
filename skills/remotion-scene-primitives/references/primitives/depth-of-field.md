# Depth of field (focus band)

![Depth of field: start, middle, end](img/depth-of-field.webp)

*Guide.* A sheet of rows rolled and tilted in 3D. Red: the edges of the sharp band, lying along the rows (angled with the plane), racking once from one row to another. Blue: the row it lands on. Yellow: text; outside the band, blurred and dimmed.

Camera & planes · kit: `assets/DepthOfField.tsx`

**Looks like.** Only a band of the frame is sharp, lying along the tilted plane's rows (angled with the plane,
not horizontal on screen); on either side the scene melts into a soft, darker blur, as if shot with a long lens.
On a tilted plane the band is where the sheet crosses the focal distance; face-on it isolates one row. Holding
the band on what matters says more than racking it.

**Use when.** Tilted UI shots, used sparingly: the band holds through a shot, on the look point or on the words
being typed, and moves only for a payoff (one or two racks in a film). Not on every new row. Also any frame with
more text than the viewer should read.

| Parameter | Default | Range and notes |
|---|---|---|
| band centre | 50% | 40-65%; the newest row usually sits at 55-65% |
| band (sharp) | 16% of height | 10-35% |
| feather | 12% | each side; under 6% the edge shows as a line |
| blur outside | 7 px at 1080p | 4-14 px; scale with output height |
| dim outside | brightness 0.55 | 0.4-0.8; sinks the blur into black |
| angle | along the plane's rows | `bandAlong(pose, row, size)` from `TiltedPlane.tsx` gives `at`, `cx` and `angle` |
| rack | 0.6-1 s | `bezier(0.65, 0, 0.35, 1)` between two band centres; one or two per film |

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

Wrap the whole tilted shot: `<FocusBand><TiltedShot …/></FocusBand>`. This snippet's band is level on screen;
on a rolled plane, angle it with the kit (below). The children must be a pure function of
the frame, since both copies have to match pixel for pixel. The band's filter and mask sit above the plane's
perspective, so panels inside keep their 3D thickness; a filter or mask anywhere below it would flatten them.

**The angled band (kit).** `DepthOfField` takes `angle` (degrees, the band's direction on screen) and `cx` (a point
on its centre line, % of width) beside `at`. Compute all three from the camera so the band lies along a row:

```tsx
const pose = poseAt(cam, frame / fps, fps, len); // the same camera you pass TiltedPlane
const focus = bandAlong(pose, rowPoint, { width, height }); // rowPoint: [x, y] on the sheet, px
return (
  <DepthOfField {...focus} band={16}>
    <TiltedPlane width={W} height={H} from={pose}>…</TiltedPlane>
  </DepthOfField>
);
```

At `angle={0}` it is the plain horizontal band. To rack, move `rowPoint` from one row to another (eased) and let
`bandAlong` keep the angle right as the camera moves.

**Variations.**
- *Rides the typed line:* the band follows the input row (`bandAlong` on the caret's row) as the camera moves,
  so the words being typed stay sharp; as the line leaves the frame the band eases to the frame centre, so it
  carries across the cut into the next shot's band.
- *Vertical band:* `to right` gradient for a plane that recedes sideways (rotateY-dominant shots).
- *Blur by depth:* in a z-stack or dolly, skip the mask and give each layer
  `blur(|z - focusZ| / 80 px)`; rack by animating `focusZ`.
- *Face-on falloff:* one sharp row, the rows below at `blur(i * 2.5px)` and `opacity 1 - i * 0.3`. See
  [dim-the-rest](dim-the-rest.md).
- *Glow in focus:* add `text-shadow: 0 0 18px rgba(255,255,255,.25)` to the sharp copy only.

**Cost.** Two full renders plus a large blur per frame: roughly 2-3× the scene alone. Keep blur radii small, use
one band per frame, and never nest two bands.

**Pairs with.** [tilted-plane](tilted-plane.md), [camera-orbit](camera-orbit.md), [focus-follow](focus-follow.md), [phone-macro](phone-macro.md),
[node-graph](node-graph.md).

**Seen in.** [Multi-agent workflow with Sentry and Cursor @ 0:00-0:31](https://www.youtube.com/watch?v=1xK4y43b01E&t=0s) (a one-take, the band follows the feed) ·
[GitHub Copilot agent for Linear @ 0:00-0:09](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=0s) ·
[Product Intelligence @ 0:09-0:16](https://www.youtube.com/watch?v=rGvQ_rnCmyc&t=9s) ·
[Coding Sessions on mobile @ 0:00-0:17](https://www.youtube.com/watch?v=QGeI2cI-S-g&t=0s) ·
[Introducing Linear Diffs @ 0:09-0:12](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=9s), [0:39-0:44](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=39s) ·
[Loops in Linear @ 0:12-0:17](https://www.youtube.com/watch?v=_gBF27M7NHI&t=12s) (rack between stacked rings).