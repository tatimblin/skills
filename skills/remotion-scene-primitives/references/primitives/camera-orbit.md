# Camera orbit

![Camera orbit: start, middle, end](img/camera-orbit.webp)

*Guide.* Grey: an app window lying in 3D. Blue: the subject panel. Red: one row, a fixed point on the sheet; watch the side that recedes swap from left to right as the yaw sweeps one way. Yellow: text.

Camera & planes · kit: `assets/TiltedPlane.tsx` with `assets/path.ts`

**Looks like.** The camera circles the window in real 3D, always aimed at it. The yaw sweeps steadily one way
(say +18° to -20°) while the tilt and the roll change with it, and the look point drifts across the window, from
the header down to the input. It is never out and back: no reversal, no stop, no landing on a beat. The window is
small in the frame, so the camera travels a short way, slowly.

**Use when.** An opening shot (it is already moving on frame 0); any shot where one window carries a beat on its
own and a straight slide would feel flat. One orbit per shot.

| Parameter | Default | Range and notes |
|---|---|---|
| yaw sweep | +18° → -20° | 25-45° per shot, one direction, linear |
| tilt | 22° → 34° | drifts with the yaw, same direction all shot |
| roll (turn) | -14° → -22° | drifts with the yaw |
| zoom | 0.9 → 1.0 | a slow push at most; the window stays small so the travel is short |
| look point | header → input | a straight line or a monotone spline (`glidePt`), never a curve that doubles back |
| lead | 0.6 s | the orbit has already run this long on frame 0, so the first frame is mid-move |
| curve | linear | no ease at either end; the shot cuts away while it is still turning |

```tsx
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

type Range = [number, number];

/** A camera circling a sheet in 3D, always aimed at it: every angle sweeps one way at constant speed. */
export const OrbitShot: React.FC<{
  width: number;
  height: number;
  /** Plane points (px from the sheet's top-left) the camera looks at on the first and the last frame. */
  look: [[number, number], [number, number]];
  yaw?: Range;
  tilt?: Range;
  turn?: Range;
  zoom?: Range;
  /** Seconds the orbit has already run on frame 0. */
  lead?: number;
  /** Seconds the camera runs on; the Sequence's own by default. Pass output time to run across trims. */
  clock?: number;
  perspective?: number;
  children: React.ReactNode;
}> = ({ width, height, look, yaw = [18, -20], tilt = [22, 34], turn = [-14, -22], zoom = [0.9, 1], lead = 0.6, clock, perspective = 1600, children }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const s = clock ?? frame / fps;
  // linear and unclamped: full speed on the first frame and on the last
  const k = (s + lead) / (durationInFrames / fps + lead);
  const m = ([a, b]: Range) => a + (b - a) * k;
  const x = m([look[0][0], look[1][0]]);
  const y = m([look[0][1], look[1][1]]);
  return (
    <AbsoluteFill style={{ background: '#000', perspective }}>
      <div
        style={{
          position: 'absolute', left: '50%', top: '50%', width, height,
          transformOrigin: '0 0',
          transformStyle: 'preserve-3d', // keeps the window's slab; never a filter or mask on this div
          // the camera's angles pivot around the look point, so the window stays aimed at while the view circles it
          transform: `scale(${m(zoom)}) rotateX(${m(tilt)}deg) rotateY(${m(yaw)}deg) rotateZ(${m(turn)}deg) translate(${-x}px, ${-y}px)`,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};
```

Use it inside a `<Sequence>` as long as the shot. With the kit, the same move is a pose computed per frame and
passed to `TiltedPlane`'s `from`: `yaw: lerp(k, 18, -20)` and so on, with the look point on
`glidePt(s, [[-0.6, header], [arrive, prompt], [len, hint]])` from `assets/path.ts` when it should pass a few
points (its first key before 0, so the path is moving on frame 0). Keep a [focus band](depth-of-field.md) on the
look point, angled with the plane (`bandAlong`), and spend at most one rack in the shot.

**Variations.**
- *Orbit and slow push:* zoom 1.32 → 1.46 over the shot, still linear; the push and the turn are one move.
- *Across a trimmed edit:* drive it with `clock` in output seconds, so cutting waiting time inside the shot never
  jumps the orbit; only the content jumps.
- *A window arriving on an orbit:* the window, not the camera, swings in on one arc; see [arc-in](arc-in.md).

**Pitfall.** An "arc" built as a path out to one side and back reverses in view. An orbit is a turn about the
subject, one direction, for the whole shot.

**Pairs with.** [depth-of-field](depth-of-field.md) (an angled band), [tilted-plane](tilted-plane.md),
[travel-through](travel-through.md), [paper-stack](paper-stack.md).

**Seen in.** A built short (a two-person terminal teaser): the opening shot circles the terminal window from its
header down to the prompt while the first command types, yaw +18° → -20° over 5 s, one rack.
