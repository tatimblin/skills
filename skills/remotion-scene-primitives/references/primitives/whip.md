# Whip (blur-whip re-angle, whip pan)

![Whip: start, middle, end](img/whip.webp)

*Guide.* Blue: the dial. Red: a bead on its rim, to follow the swing from the wide view to the close, steep one.

Transitions · shot: `assets/shots/whip.tsx` (`WhipReangle`)

**Looks like.** A fast camera swing with heavy motion blur that jumps from one view of the same object to a much
closer, steeper one, without a cut. Mid-whip only a bright rim or edge reads, a hot arc in a corner, and it
brightens like a glint. The flat variant is a whip pan: a 0.3 s lateral slide between two columns of a board.

**Use when.** Switching acts within one metaphor (triggers → actions on the same dial); jumping laterally on a
board while keeping continuity. At most once per film.

| Parameter | Default | Range and notes |
|---|---|---|
| length | 0.8 s | 0.6-1 s re-angle; 0.3 s pan |
| curve | `EASE.inOut` on top of a steady carry | `EASE.whip` (expo) is stronger; raise `drift` with it so the stage still carries speed at both ends |
| re-angle | rotateX 62 → 70°, rotateZ 0 → -25°, scale 1 → 1.8 | |
| blur | `sin(p·π) × 14 px` | peaks mid-move, 0 at both ends |
| glint | brightness 1 → 1.6 → 1 | |

```tsx
import { WhipReangle } from './kit/shots/whip';

<Sequence durationInFrames={Math.round(1.6 * fps)}>
  <WhipReangle at={1.5} duration={0.8}>
    <Dial />
  </WhipReangle>
</Sequence>
```

**Customize.**
1. *Props:* `at` (shot-clock seconds the whip starts: 1.5 is 0.5 s after the cut), `duration`, `from` / `to`
   (tilt, turn, zoom of the stage), `drift` (the steady carry per second on every field, same signs as the whip,
   so the stage is turning before and after it), `ease`, `blur`, `lead`, `clock`, `perspective`.
2. *Slot:* `children` is the object being whipped around, centred on the stage plane.
3. *Motion only:* `view(t, props)` in `whip.view.ts` gives the stage pose; `whipAt(t)` the progress and the smear.
4. *Copy and edit:* keep the zero-size anchor (a frame-sized plane tilted 70° and scaled 1.8× crosses the camera
   and Chrome drops it) and the black ground outside the blur; the header lists the invariants.

The trailing copies triple the render cost for those few frames only. For true motion blur, wrap the moving scene
in `@remotion/motion-blur` instead (it re-renders sub-frames).

**Variations.**
- *Whip pan:* `translate: ${interpolate(frame, [a, a + 9], [0, -width], {easing: Easing.inOut(Easing.exp)})}px 0px`
  on a board wider than the frame, with an SVG `feGaussianBlur stdDeviation="20 0"` keyed to the speed.
- *Side swap:* a quick mirror of the angle (rotateZ +25 → -25) between two labels on the same ring.

**Pairs with.** [dial-carousel](dial-carousel.md), [orbit-ring](orbit-ring.md), [tilted-plane](tilted-plane.md).

**Seen in.** [Loops updates @ 0:07](https://www.youtube.com/watch?v=eQirSQ6Vpkw&t=7s) (dial → rim), [0:13](https://www.youtube.com/watch?v=eQirSQ6Vpkw&t=13s) (side swap) ·
[Cursor cloud agents for Linear @ 0:12-0:14](https://www.youtube.com/watch?v=1h_KVdzL7jE&t=12s) (pan).