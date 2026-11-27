# Travel through

![Travel through: start, middle, end](img/travel-through.webp)

*Guide.* Blue: the window the shot was about, leaving frame left. Red: the next window, already moving on its own, entering right. Grey arrow: the camera's direction and speed, the same in every frame.

Transitions · shot: `assets/shots/travel-through.tsx` (`TravelThrough`)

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
import { TravelThrough } from './kit/shots/travel-through';

<Sequence durationInFrames={Math.round(2.5 * fps)}>
  <TravelThrough
    a={<WindowChrome width={1000} height={640} title="Prompt">…</WindowChrome>}
    b={<WindowChrome width={1000} height={640} title="Result">…</WindowChrome>}
    gap={1500} speed={650} bDrift={{ x: 40, z: -30, ry: -2 }}
  />
</Sequence>
```

**Customize.**
1. *Props:* `speed` (camera px/s, constant), `start` (the camera's stage x at clock 0, `lead` before the cut),
   `gap`, `depth`, `aDrift` / `bDrift` (each window's own motion per second), `angles` (tilt, turn, yaw, zoom),
   `lead`, `clock` (output time, to carry the move across a cut), `perspective`.
2. *Slots:* `a` and `b` are the two windows: any UI.
3. *Motion only:* `view(t, props)` in `travel-through.view.ts` gives the camera pose and both windows as layers.
4. *Copy and edit:* one camera speed, no re-angle at the handover, each window its own drift; the header lists
   the invariants.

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
