# Arc in (the hinge)

![Arc in: start, middle, end](img/arc-in.webp)

*Guide.* Grey: the window already in the frame. Red: the second window, swinging in on one arc about a pivot in front of the stack. Blue: its card, landing over the first window. Yellow: text.

Camera & planes · shot: `assets/shots/arc-in.tsx` (`ArcIn`) · kit: `assets/path.ts` (`approach`)

**Looks like.** A window enters on one arc about a pivot in front of the stack, like a door or a page swinging
in. Its angle falls from about 70° toward 0 fast, then keeps creeping past it, so it never settles: one
trajectory, no second phase, no stop. It comes from close to the camera and to one side, and lands over the
window already there, covering most of it. The window beneath dims and softens as it is covered.

**Use when.** A second person, session or result joins the shot without a cut; the moment one window lands on
another (a handoff, a reply arriving). Time it so the window's payoff (its card, its first line) lands as it
arrives.

| Parameter | Default | Range and notes |
|---|---|---|
| start angle | 70° | 60-75° on the arc |
| pivot radius | 1500 px | the window sits on a circle whose centre is in front of the stack, so it stays in front |
| time constant τ | a third of the time to its payoff | 95% of the way at 3τ |
| creep | 1.5°/s | 1-2; it keeps turning after it arrives; under 1 it has all but stopped by the last frame |
| turn of the window | rotateY = -0.6 × the arc angle | plus a little rotateX and roll that fade out with the swing |
| beneath | dim 0 → 0.45, blur 0 → 2 px | eased in with the swing |

```tsx
import { ArcIn } from './kit/shots/arc-in';

<Sequence durationInFrames={3 * fps}>
  <ArcIn back={<HerTerminal />} front={<HisTerminal />} w={900} h={600} start={62} radius={1300} tau={0.55} offset={[150, 150]} />
</Sequence>
```

**Customize.**
1. *Props:* `w`/`h`, `at` (shot-clock second the swing starts; frame 0 is `lead`, 1 s, so `at: 0` is a second
   into the swing at the cut, `at: 1.4` starts it 0.4 s in when the arrival is the beat), `start`, `radius`, `tau`,
   `creep`, `offset`, `camera` (`{ tilt, turn, zoom }`), `perspective`, `clock`.
2. *Slots:* `back` (the window already there) and `front` (the one swinging in): any UI, the same size.
3. *Motion only:* `view(t, props)` in `arc-in.view.ts` gives both windows as layers; `swingAt()` the swing's
   progress (for the dim beneath).
4. *Copy and edit:* the swing is `approach()` plus the creep, the back window drifts on its own; the header lists
   the invariants.

The swing is `approach()` from `assets/path.ts` (`1 - exp(-(s - s0) / τ)`) plus the creep. With a tilted-plane
camera, put both windows on one stage inside `TiltedPlane` and place each with its own `translate3d` and
rotations (keep `preserve-3d` on every wrapper so the slabs show). Keep the pivot in front: with the near edge
closer than the `perspective` distance Chrome drops the whole plane, so check the first frames.

**Variations.**
- *From the side:* the same arc from off-frame right with no rise (`fy` constant): a page turning onto the stack.
- *Opposite hinges:* two windows each turning on their own hinge, one swinging forward while the other recedes;
  never the same rotation on both.
- *Slide that never settles:* drop the arc and move x only, `x = rest + 1750 × (1 - k)`: fast in, still creeping
  at the shot's end. It replaces an ease-out that stops dead.

**Pairs with.** [paper-stack](paper-stack.md), [camera-orbit](camera-orbit.md), [end-card](end-card.md) (*Title
over the last shot*: the window keeps creeping under the name).

**Seen in.** A built short (a two-person terminal teaser): the second person's window swings in over the first
person's as the plan reaches her, 70° → 0 on a 1500 px arc, and keeps turning at 0.5°/s to the fade.
