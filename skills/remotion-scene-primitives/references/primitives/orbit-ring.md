# Orbit ring with a comet

![Orbit ring with a comet: start, middle, end](img/orbit-ring.webp)

*Guide.* Blue: the ring. Red: the comet running from step to step. Yellow: step labels, brightening as the comet arrives.

Diagrams & abstract · shot: `assets/shots/orbit-ring.tsx` (`OrbitRing`) · kit: `assets/SelfDrawingPath.tsx` (`Comet`)

**Looks like.** A thin white ring lies back in 3D like an orbit, with a tick-mark track and a dotted inner ring.
Labelled steps sit around it in wide-tracked monospace caps. A bright comet (white head, glow, fading tail) runs
from step to step, and each label brightens as the comet reaches it. The camera rides along the ring at close
range, so only an arc shows; an occasional pull-back reveals the whole loop. Pure greyscale on black.

**Use when.** An automation, a cycle, a pipeline: any feature whose truth is "this, then this, then back".
The 2026 replacement for UI when the feature has no screen worth showing.

| Parameter | Default | Range and notes |
|---|---|---|
| plane | rotateX 62°, rotateZ -15° | rotateX 55-70°, rotateZ -10 to -30° |
| comet | one step per 1.8 s | one constant speed, never stopping on a step; tail 20% of the ring |
| labels | mono caps, 0.15em tracking, 50% → 100% when active | inline inverted chips (`•BUG`) |
| camera | zoom 1.6 close on an arc, drifting one way | pull back to 0.7 over the shot for the wide, linear |
| ground | black + soft radial lift at top centre | vignette |

```tsx
import { OrbitRing } from './kit/shots/orbit-ring';

<Sequence durationInFrames={6 * fps}>
  <DepthOfField at={50} band={24}>
    <OrbitRing steps={['TRIAGE', 'ASSIGN', 'FIX', 'REVIEW', 'SHIP']} every={1.8} zoom={[1.6, 1.7]} look={[800, 100]} />
  </DepthOfField>
</Sequence>
```

**Customize.**
1. *Props:* `steps`, `every` (seconds per step: the comet's one constant speed), `from` (where the head is at
   clock 0), the camera's `look` point and `zoom`/`tilt`/`turn` ranges (clock 0 → the last frame), `lead` (1 s: the
   comet is already running at the cut), `seconds`, `clock`, `color`/`width`/`tail` for the comet.
2. *Slots:* `renderStep(step, i, light)` draws each label (mono caps by default); `ring` replaces the ring's
   drawing (any svg in the 1600 × 1600 box).
3. *Motion only:* `view(t, props)` in `orbit-ring.view.ts` gives the camera, the comet (by distance along the
   ring) and each label's light; `headAt()`, `nearAt()` and `onRing()` are exported for your own drawing.
4. *Copy and edit:* the comet never eases between steps (that stops it on each); keep it linear. The headers list
   the invariants.

Wrap it in a [focus band](depth-of-field.md) at 50% so the far side of the ring softens. Labels lie on the plane
and foreshorten (reading almost italic); to keep them upright, counter-rotate each with `rotateZ(15deg)
rotateX(-62deg)` and `transform-style: preserve-3d` on the plane.

**Variations.**
- *Stacked loops:* several rings at `translateZ(-400px)` steps (see [depth-stack](depth-stack.md)); rack focus
  from one to the next and crane down between them.
- *Full-loop wide:* pull back (zoom 1.6 → 0.7 across the shot, linear), let the comet complete the loop, dim the ring to
  30%, then cut.
- *Collapse to the glyph:* scale the ring group to 0.1 with growing blur, cross to the feature's icon drawn with
  [self-drawing-path](self-drawing-path.md), then the [end card](end-card.md).

**Pairs with.** [dial-carousel](dial-carousel.md), [depth-stack](depth-stack.md), [whip](whip.md), [end-card](end-card.md).

**Seen in.** [Loops in Linear @ 0:00-0:26](https://www.youtube.com/watch?v=_gBF27M7NHI&t=0s) (Jul 2026: macro rides, a wide at 9-11 s, stacked rings 12-17 s, pull-back 24-26 s, collapse to glyph 27-29 s) ·
[Loops updates @ 0:08-0:20](https://www.youtube.com/watch?v=eQirSQ6Vpkw&t=8s) (comet arriving at a bead, labels swapping on arrival).