# Lift to tagline

![Lift to tagline: start, middle, end](img/lift-to-tagline.webp)

*Guide.* Red: the hero, tilting back and carrying on up and away at a steady speed. Yellow: the tagline fading in beneath.

Transitions · shot: `assets/shots/lift-to-tagline.tsx` (`LiftToTagline`)

**Looks like.** The last product object, almost face-on, tilts back and carries on up out of the top of the frame
at the speed it already had while a two-line tagline fades in below it. The motion never stops between the product section and
the end card; there is no cut.

**Use when.** Only when a lift is the point. In a teaser the windows should keep their trajectories into the end:
don't settle, tilt back or lift them; see [end-card](end-card.md), *Title over the last shot*. Otherwise, the
bridge from the demo to the end card in a cut-free film.

| Parameter | Default | Range and notes |
|---|---|---|
| lift | 2 s, translateY 0 → -60% of height, linear | the object's existing velocity carried on: no acceleration from rest, no settle before it |
| tilt back | rotateX 5° → 20° | |
| hero fade | opacity 1 → 0 from 0.7 s to 2 s | |
| tagline | opacity 0 → 1 over 0.6 s per line, line 1 already resolving at the cut, line 2 0.3 s later, rise 8 px | holds ~2 s after the lift |
| type | 2 lines, sentence case, full stop, ~6% of height | weight 400-500 |

```tsx
import { LiftToTagline } from './kit/shots/lift-to-tagline';

<Sequence durationInFrames={Math.round(2.6 * fps)}>
  <LiftToTagline hero={<LastCard />} tagline={['Built for the way', 'you already work.']} rise={324} />
</Sequence>
```

**Customize.**
1. *Props:* `rise` (px/s, match the speed the hero had in the shot before), `tilt` and `tiltRate`, `passAt` (the
   shot-clock second the hero passes its rest pose; the cut by default), `fade`, `lines` (each line's start: the
   first is already resolving at the cut), `reveal`, `lift`, `size`, `lead`, `clock`.
2. *Slots:* `hero` is any UI; `tagline` is one node per line.
3. *Motion only:* `view(t, props)` in `lift-to-tagline.view.ts` gives the hero (an object) and each line (a reveal).
4. *Copy and edit:* the hero lifts at one speed and never settles; the header lists the invariants.

**Variations.** Drop the tagline and let the hero lift into black, then cut to the [end card](end-card.md); or
lift the whole [card cascade](card-cascade.md)'s last card.

**Pairs with.** [card-cascade](card-cascade.md), [end-card](end-card.md), [title-card](title-card.md).

**Seen in.** [Coding environment updates @ 0:10-0:14](https://www.youtube.com/watch?v=G2GCo77h5is&t=10s).