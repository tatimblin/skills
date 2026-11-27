# Depth stack (variants fanned in z)

![Depth stack: start, middle, end](img/depth-stack.webp)

*Guide.* Blue: the first variant. Red: the variants sliding in behind it, each further back, dimmer and softer.

Camera & planes · shot: `assets/shots/depth-stack.tsx` (`DepthStack`)

**Looks like.** Two or three panels (or rings, or cards) layered in depth, each further right, higher and further
back than the last, so variants can be compared in one frame. Farther panels are dimmer and softer. They slide
in from the right and back, one after another, while the camera pushes slowly. Each panel needs its own drift
after it arrives: the rig must not move them as one.

**Use when.** A feature has types or modes (scheduled vs continuous), or many instances of one thing, in 16:9.
For 9:16 or any two-window story use [paper-stack](paper-stack.md): same size, heavy overlap, independent
motion.

| Parameter | Default | Range and notes |
|---|---|---|
| offset per panel | x +220, y -90, z -300 px | |
| rig angles | rotateY -25°, rotateX 15° | |
| entry | `approach()` τ 0.5 s, from x +400 px, opacity 0 | full speed at its start, then each panel's own drift (20-40 px/s) |
| stagger | 0.3 s | 0.25-0.5 |
| blur per step back | 1.5 px | dim 15% per step |

```tsx
import { DepthStack } from './kit/shots/depth-stack';

<Sequence durationInFrames={2.5 * fps}>
  <DepthStack panels={[<ScheduledPanel key="a" />, <ContinuousPanel key="b" />, <ManualPanel key="c" />]} stagger={0.3} />
</Sequence>
```

**Customize.**
1. *Props:* `start`, `stagger`, `tau` (shot-clock seconds; frame 0 is `lead`, 1 s, so every entry has begun at the
   cut and the last is still sliding in), `step` (offset per panel), `from` (entry distance), `tilt`, `yaw`,
   `push`, `soften` (blur per step back; 0 for slabbed panels), `origin`, `perspective`, `clock`.
2. *Slot:* `panels` are any UI, front first.
3. *Motion only:* `view(t, props)` in `depth-stack.view.ts` gives the rig's pose and each panel's layer (entry
   plus its own drift); render them as rings, cards or slabs.
4. *Copy and edit:* give every panel its own drift (the audit flags a rigid group); the header lists the
   invariants.

**Variations.**
- *Stacked rings:* the same rig with diagram rings at `translateZ(-400px)` steps; rack focus between them by
  animating which index has zero blur.
- *Before / after:* two panels only, the newer one in front and sharp.

**Pitfall.** `filter`, `opacity < 1` and `overflow: hidden` on a `preserve-3d` parent flatten its children into
one plane. Put them on the children.

**Thick panels.** When the stack turns far enough to show edges, give each panel a slab (`assets/Slab.tsx`: 1 px
slices behind the face, 8 px by default). A slab needs `preserve-3d` from the panel up to the rig, which
the per-panel `filter` and `opacity` above break: drop them for those panels and darken the farther faces in
their own colours instead.

**Pairs with.** [converging-strands](converging-strands.md), [orbit-ring](orbit-ring.md),
[title-card](title-card.md) (a mono-caps title dissolving over the stack).

**Seen in.** [Introducing Linear Releases @ 0:12-0:15](https://www.youtube.com/watch?v=6dIwFoQ0eVg&t=12s) (three release panels) ·
[Loops in Linear @ 0:12-0:17](https://www.youtube.com/watch?v=_gBF27M7NHI&t=12s), [0:24-0:26](https://www.youtube.com/watch?v=_gBF27M7NHI&t=24s) (stacked rings).