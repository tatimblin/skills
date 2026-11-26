# Travel through

![Travel through: start, middle, end](img/travel-through.webp)

*Guide.* Blue: the window the shot was about, leaving frame left. Red: the next window, already moving on its own, entering right. Grey arrow: the camera's direction and speed, the same in every frame.

Transitions

**Looks like.** The camera keeps moving past one window, through black or past its edge, and finds the next one
already in motion. The change of subject is a place, not an edit: the camera's speed and direction carry
straight through the handover, and the second window enters the frame on its own path, not the camera's.

**Use when.** Changing subject inside a demo: from one window to another, from the input to where the result
appears. Use it instead of a matched-angle reframe. When moving through space would mislead (the same window
seen twice, two places that aren't next to each other), use a plain hard cut instead.

| Parameter | Default | Range and notes |
|---|---|---|
| camera speed | 600-900 px/s on the stage | constant through the handover; never a stop between the windows |
| gap | 1.5-2 window widths | enough black, or an edge, to read as space |
| second window | its own drift (x 40 px/s, z -30 px/s, a slow turn) | deeper or nearer than the first |
| angles | the shot's, drifting | no re-angle at the handover |
| handover | 0.6-1.2 s | the time with neither window centred |

```tsx
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

type Drift = { x?: number; y?: number; z?: number; ry?: number };

/** The camera slides past `a` to `b` at one speed; `b` is already moving on its own. */
export const TravelThrough: React.FC<{
  a: React.ReactNode;
  b: React.ReactNode;
  /** Stage px between the two windows' centres. */
  gap?: number;
  /** Camera px per second, constant the whole shot. */
  speed?: number;
  /** The camera's x on frame 0 (it is already moving). */
  start?: number;
  /** `b`'s own motion per second, and its depth. */
  drift?: Drift;
  depth?: number;
  view?: { tilt: number; turn: number; yaw: number; zoom: number };
}> = ({ a, b, gap = 1700, speed = 700, start = -300, drift = { x: 40, z: -30, ry: -2 }, depth = -200, view = { tilt: 20, turn: -8, yaw: -10, zoom: 0.8 } }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const cam = start + speed * s;
  const centred: React.CSSProperties = { position: 'absolute', left: 0, top: 0, translate: '-50% -50%', transformStyle: 'preserve-3d' };
  return (
    <AbsoluteFill style={{ background: '#000', perspective: 1600 }}>
      <div
        style={{
          position: 'absolute', left: '50%', top: '50%', transformStyle: 'preserve-3d',
          transform: `scale(${view.zoom}) rotateX(${view.tilt}deg) rotateY(${view.yaw}deg) rotateZ(${view.turn}deg) translateX(${-cam}px)`,
        }}
      >
        <div style={centred}>{a}</div>
        <div style={{ position: 'absolute', left: 0, top: 0, transformStyle: 'preserve-3d', transform: `translate3d(${gap + (drift.x ?? 0) * s}px, ${(drift.y ?? 0) * s}px, ${depth + (drift.z ?? 0) * s}px) rotateY(${(drift.ry ?? 0) * s}deg)` }}>
          <div style={centred}>{b}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
```

With the kit, it is one `TiltedPlane` over a stage holding both windows, its camera on `steady()` or `glide()`
from `assets/path.ts` with keys on both sides of the handover, so the speed is continuous. When the move spans a
cut (two shots of one camera path), run both shots on one clock: the second calls `steady(len + s, a, b, len)` and
opens at the speed the first left with. Unmount a window once it is out of frame: Chrome drops a plane that
crosses the camera, and an unseen window still costs render time.

**Variations.**
- *Past the edge:* the next window is beyond the first one's edge, in the same plane; the camera slides off one
  and onto the other with no black between.
- *Down the height:* in 9:16, travel down or up instead of across: from a window's input to where its result
  will appear, or to the window below.
- *Through black:* the gap is pure black for half a second; the next window comes out of the dark (dim 0.3 → 1)
  as the camera reaches it.
- *Plain cut:* when no move through space is honest, cut hard; the next shot opens already moving.

**Pairs with.** [camera-orbit](camera-orbit.md), [blur-through](blur-through.md) (into and out of black),
[tilted-plane](tilted-plane.md), [paper-stack](paper-stack.md).

**Seen in.** A built short (a two-person terminal teaser): one steady move up the first window, from the prompt
being typed to where the plan appears, carried at the same speed across the cut into the plan shot.
