# Paper stack (falling cards)

![Paper stack: start, middle, end](img/paper-stack.webp)

*Guide.* 9:16. Blue: the front sheet, the subject, arriving from close and above on its own path. Red: the sheet beneath, dimmed and softened, drifting up and back on a different path. Their offsets change from frame to frame: they never move as one. Yellow: text.

Camera & planes · shot: `assets/shots/paper-stack.tsx` (`PaperStack`)

**Looks like.** Two or three sheets of the same size overlap heavily, like paper on paper: the front one covers
most of the one beneath, which shows only along an edge or a corner. Each sheet drifts on its own path, with its
own tilt and timing, like playing cards falling in slow motion. The one beneath is dimmer and softer and catches
a soft shadow from the one above. Size differences come only from depth, never from the crop.

**Use when.** Two people, two sessions, before and after, a request and its reply: any two-window story, and in
9:16 especially, where side by side doesn't fit. It replaces [depth-stack](depth-stack.md)'s diagonal fan in
vertical formats.

| Parameter | Default | Range and notes |
|---|---|---|
| sheet size | the same crop for all | page-like, about 1:1.2 to 1:1.6 in 9:16 ([window-chrome](window-chrome.md), *Crop to the action*) |
| overlap | the front covers 60-80% of the back | offset by an edge's worth: 80-260 px |
| z gap | 16-40 px | plus a soft shadow at (+16, +24), blur 30 px |
| back sheet drift | y -18 px/s, z -30 px/s, roll -0.8°/s | up and back, to the end of the shot |
| front sheet | its own path | an [arc-in](arc-in.md), a slide that never settles, or a slow zoom, tilt and roll |
| beneath | dim 0.45, blur 2-2.5 px | on the sheet's content, not on a `preserve-3d` parent |

```tsx
import { PaperStack } from './kit/shots/paper-stack';

<Sequence durationInFrames={4 * fps}>
  <PaperStack w={720} h={980} tilt={22} turn={-8} sheets={[
    { content: <A />, at: { x: -70, y: -170 }, drift: { y: -18, z: -30, rz: -0.8 }, dim: 0.35, soft: 1.5 },
    { content: <B />, at: { x: 90, y: 150, z: 30, rz: 3 }, drift: { x: 26, y: 8, rz: 0.9, ry: -2.5 }, enter: { y: -700, z: 500, rz: -8, tau: 0.8 } },
  ]} />
</Sequence>
```

**Customize.**
1. *Props:* per sheet `at` (its place at shot-clock 0, `lead` = 1 s before the cut), `drift` (per second),
   `enter` (a decaying offset: its arrival, a second in at the cut), `dim`, `soft`; the stage's `w`/`h`, `tilt`,
   `turn`, `zoom`, `push`, `perspective`, `clock`.
2. *Slots:* each sheet's `content`: any UI of the same crop (two terminals, a request and its reply).
3. *Motion only:* `view(t, props)` in `paper-stack.view.ts` gives the camera's pose and every sheet as a layer.
4. *Copy and edit:* no two sheets share a drift, and each drift reads on the last frame; the header lists the
   invariants.

The stage camera pushes on its own (`push`, zoom per second), so three things move, each its own way. A drift of
a few px/s reads as parked next to an arrival: the audit (`assets/audit.ts`) flags a sheet whose last-frame speed
is under 5% of its peak. The blur and dim sit on each sheet's content, never on the stage, so the
stage keeps `preserve-3d` and the slabs show.

**Variations.**
- *One arrives:* the back sheet is in frame from the start; the front one comes in on an [arc-in](arc-in.md).
- *Moving out from under:* the back sheet slides slowly to one side, staying partly covered the whole time.
- *Three sheets:* a third peeks along the other edge; more than three reads as a pile, not paper.
- *Into the end:* every sheet keeps its drift under the name ([end-card](end-card.md), *Title over the last
  shot*).

**Pitfall.** One rig moving every sheet: two windows whose transforms change by the same amount each frame read
as one card. Give each sheet its own drift, tilt and timing.

**Pairs with.** [arc-in](arc-in.md), [camera-orbit](camera-orbit.md), [depth-of-field](depth-of-field.md) (the
band on the front sheet, moving once at most), [window-chrome](window-chrome.md).

**Seen in.** A built short (a two-person terminal teaser): two same-size 30 × 90 terminal crops, the second
person's covering most of the first's, his drifting up and back at 5 and 8 px/s while hers arcs in and keeps
turning to the fade.
