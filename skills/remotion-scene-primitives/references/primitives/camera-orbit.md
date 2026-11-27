# Camera orbit

![Camera orbit: start, middle, end](img/camera-orbit.webp)

*Guide.* Grey: an app window lying in 3D. Blue: the subject panel. Red: one row, a fixed point on the sheet; watch the side that recedes swap from left to right as the yaw sweeps one way. Yellow: text.

Camera & planes · shot: `assets/shots/camera-orbit.tsx` (`OrbitShot`), on `assets/TiltedPlane.tsx`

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
| lead | 1 s | the orbit has already run this long on frame 0, so the first frame is mid-move |
| curve | linear | no ease at either end; the shot cuts away while it is still turning |

```tsx
import { OrbitShot } from './kit/shots/camera-orbit';

<Sequence durationInFrames={5 * fps}>
  <OrbitShot width={1700} height={1100} look={[[620, 360], [980, 640]]} yaw={[18, -20]} focus>
    <WindowChrome width={1700} height={1100} title="Terminal">{/* the command already typing */}</WindowChrome>
  </OrbitShot>
</Sequence>
```

**Customize.**
1. *Props:* `look` (plane points at clock 0 and on the last frame), `yaw`, `tilt`, `turn`, `zoom` ranges, `lead`
   (1 s: the orbit is mid-turn on frame 0), `seconds`, `focus` (a band on the look point), `clock` (output time, so
   trimming waiting time inside the shot never jumps the orbit), `perspective`.
2. *Slot:* `children` is the window being circled: any UI.
3. *Motion only:* `view(t, props)` in `camera-orbit.view.ts` gives the pose per clock time; pass it to
   `TiltedPlane`'s `from`, or `glidePt()` the look point through more keys (its first key before 0) in a copy.
4. *Copy and edit:* keep every range one-directional and linear; the header lists the invariants.

Keep a [focus band](depth-of-field.md) on the look point, angled with the plane (`bandAlong`), and spend at most
one rack in the shot.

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
