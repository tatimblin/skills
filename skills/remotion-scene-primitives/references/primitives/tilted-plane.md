# Tilted plane drift

![Tilted plane drift: start, middle, end](img/tilted-plane.webp)

*Guide.* Grey: an app window lying as a sheet in 3D, with its slab edge. Blue: the subject panel. Red: one row, a fixed point on the sheet that shows the camera's drift. Yellow: text.

Camera & planes · kit: `assets/TiltedPlane.tsx`

**Looks like.** A real UI view (a window, a panel, a document, a diagram) lies in 3D like a sheet of paper on a
desk, tilted back and rolled, bleeding off two or more frame edges. The camera never stops: it slides across the
sheet *while* pushing in a few percent, one move, while the content animates on its own. Black beyond the sheet. This is the
default container for every UI beat in the 2026 films.

**Use when.** Any product shot that would otherwise be a flat screenshot. Pair it with a focus band.

| Parameter | Default | Range and notes |
|---|---|---|
| tilt (rotateX) | 30° | 15-35° for a UI sheet, 50-58° lying flat, 60-70° a floor or dial |
| turn (rotateZ) | -12° | -3 to -30°; flip the sign on the next shot |
| yaw (rotateY) | -15° | -20 to +20°; which side recedes |
| zoom | 1.0 → 1.08 | per shot; 2-3.5 for close shots of 1× UI |
| drift | 3-8% of frame per second | toward the subject; never zero |
| shot length | as long as its action | when two shots share a window, carry the velocity across the cut (`steady()`) |
| easing | linear | or a spline through keys (`glide()`); never an ease from rest at the start of a shot; the drift must not settle and stop |
| perspective | 1600 px | 1200-2200; lower is more dramatic |
| thickness | `'md'`, 8 px | `'sm'` 5 px, `'lg'` 14 px; fixed, not scaled by width |

```tsx
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

type Pose = { x: number; y: number; zoom: number; tilt: number; turn: number; yaw: number };

/**
 * Puts plane point (x, y) at frame centre and pivots every angle around it, drifting from `from` to `to` at one
 * speed: already moving on the first frame, still moving on the last.
 */
export const TiltedShot: React.FC<{ width: number; height: number; from: Pose; to: Pose; children: React.ReactNode }> = ({
  width, height, from, to, children,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = frame / durationInFrames; // linear: no ease from rest, no settle
  const m = (k: keyof Pose) => from[k] + (to[k] - from[k]) * t;
  return (
    <AbsoluteFill style={{ background: '#000', perspective: 1600 }}>
      <div
        style={{
          position: 'absolute', left: '50%', top: '50%', width, height,
          transformOrigin: '0 0',
          transformStyle: 'preserve-3d', // keeps the panels' thickness; never a filter or mask on this div
          // 3D needs a transform string: the order is the camera (zoom, angles), then the target.
          transform: `scale(${m('zoom')}) rotateX(${m('tilt')}deg) rotateY(${m('yaw')}deg) rotateZ(${m('turn')}deg) translate(${-m('x')}px, ${-m('y')}px)`,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};
```

Use it inside a `<Sequence durationInFrames={3 * fps}>` so `durationInFrames` is the shot's length.

**The kit's camera.** `TiltedPlane` moves linearly from `from` to `to` by default and keeps that speed past
`duration`. For a path through several poses pass `keys={[[0, a], [2.4, b], [5, c]]}` (seconds, poses): it glides
through them on a monotone spline, no overshoot, never stopping on a key. Pass `clock` (seconds of output time) to
run one camera path across a shot's trims, and `ease={EASE.drift}` only for a film's very last move. For an orbit
or any move you compute, pass the pose per frame as `from`. `poseAt()` gives the pose for any time, `project()`
where a plane point lands on screen, and `bandAlong()` a focus band along a row. Proven
values from a built short (a desktop window lying almost flat): tilt 58° → 50°, turn -34° → -26°, zoom 2.9 → 3.5
over 5.2 s, target drifting from the top-left corner (70, 130) to the input line (150, 330).

**Thickness: panels are slabs, not paper.** A window, card or phone on a tilted plane needs a visible edge, as when
a card turns toward the camera in the films: a lit rim along the edge and a dark body behind it. Stack 1 px rounded
slices behind the face, same size and radius, each `translateZ(-(i + 1)px)`: the first eighth (at least two slices) a bright bevel (a
160° gradient, light grey `#b4b6be` at the corners facing the light): the crisp light line ringing the face.
Keep the side behind it muted, or the edge reads as a chunky block, the rest `hsl(235 5% L%)` falling from about 20% to 8%,
and the last slice lit (`#2a2c30`) so the silhouette ends on a hard contour; 8 px in all by default.
Thinner reads sharper: a thick slab looks like a block, not a pane of glass. The kit does it: `WindowChrome`, `BrowserChrome` and `PhoneFrame` take `depth` (`'sm'` 5, `'md'` 8, `'lg'` 14 px, or px;
windows default to `'md'`, the phone to `'lg'`;
0 for flat), `assets/Slab.tsx` gives any card the same, and `TiltedPlane` takes `depth` for a bare sheet. It renders
only when every element from the panel up to the rotated plane has `transform-style: preserve-3d` (the plane's
transformed div, any flex wrapper holding several panels); a `filter`, `mask`, `opacity < 1` or `overflow: hidden`
in between flattens it, so put depth of field and fades on wrappers above the perspective container. Each slice is
a layer: about 26 per panel is cheap.

**Variations.**
- *Lying flat:* tilt 50-58° and turn about -30°: the sheet reads as an object on a table; steepest for diagrams.
- *Spring fly-in:* one `spring({damping: 15, mass: 1.1, stiffness: 90})` drives position, depth and all three
  angles from far (x +620, y +1500, z -900, rotateX 52°, rotateY -42°, rotateZ 16°) to rest (12°, -16°, -3°).
  2025 energy; the 2026 films open already in motion instead.
- *Content scroll:* translate the content inside the plane while the plane drifts; the two speeds give parallax.
- *Second camera:* cut between two poses that mirror each other (yaw +15 ↔ -15, turn -10 ↔ +10). A 16:9 launch
  habit; in a teaser prefer moving past the window to the next subject ([travel-through](travel-through.md)) or a
  plain cut.
- *Orbit:* the yaw sweeps one way across the shot while tilt and roll drift with it ([camera-orbit](camera-orbit.md)).

**Pairs with.** [depth-of-field](depth-of-field.md), [camera-orbit](camera-orbit.md), [travel-through](travel-through.md),
[prompt-type-send](prompt-type-send.md), [macro-detail](macro-detail.md), [window-chrome](window-chrome.md).

**Seen in.** [Introducing Linear Agent @ 0:00-0:29](https://www.youtube.com/watch?v=mRql2VJ99gM&t=0s), [0:36-0:45](https://www.youtube.com/watch?v=mRql2VJ99gM&t=36s) ·
[Introducing Linear Diffs @ 0:00-0:44](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=0s) ·
[Introducing Code Intelligence @ 0:01-0:08](https://www.youtube.com/watch?v=eKDf7I0TYpg&t=1s) ·
[GitHub Copilot agent for Linear @ 0:00-0:09](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=0s), [0:15-0:27](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=15s) ·
[Product Intelligence @ 0:09-0:28](https://www.youtube.com/watch?v=rGvQ_rnCmyc&t=9s) ·
[Introducing coding sessions](https://www.youtube.com/watch?v=rZk0QrxPpw8&t=0s) (inserts throughout, gentle: rotateY -6 to -12°).