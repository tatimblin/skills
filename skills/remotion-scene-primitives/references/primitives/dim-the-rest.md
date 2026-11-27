# Dim the rest

![Dim the rest: start, middle, end](img/dim-the-rest.webp)

*Guide.* Blue: what was there, dropping to a quarter. Red: the new element arriving at full strength.

Reveals & streams · shot: `assets/shots/dim-the-rest.tsx` (`DimTheRest`)

**Looks like.** In the same crop, what was there drops to about a quarter opacity (sometimes with a light blur)
and the new element arrives at full strength. The old content stays as context; the eye goes to the bright
thing. The 2025 flat films use it instead of cuts.

**Use when.** Moving attention within one UI without a cut; "this happened next"; a selection lighting up.

| Parameter | Default | Range and notes |
|---|---|---|
| dim | 1 → 0.28 over 0.3 s | 0.2-0.35, `bezier(0.16, 1, 0.3, 1)` |
| dim blur | 0 px | 2-4 px for a softer separation |
| new layer | opacity 0 → 1, rise 8 px over 0.4 s | |
| state length | 1-3 s | |

```tsx
import { DimTheRest } from './kit/shots/dim-the-rest';

<Sequence durationInFrames={2.5 * fps}>
  <DimTheRest
    blur={3}
    layers={[
      { at: 0.8, node: <div style={{ position: 'absolute', left: 260, top: 150 }}><IssuePanel /></div> },
      { at: 2.0, node: <div style={{ position: 'absolute', left: 860, top: 420 }}><AgentReply /></div> },
    ]} // `at` in shot-clock seconds: the first layer is still rising at the cut
  />
</Sequence>
```

**Customize.**
1. *Props:* `dimTo` (0.28), `rise`, `entry` (0.4 s), `dim` (0.3 s), `blur` on a dimmed layer, `lead` (1 s;
   `lead={0}` when the first layer arriving is the beat), `clock`, `background`.
   If you pass `lead={0}`, name the one thing the viewer must see begin; everything else in the shot keeps the
   default lead.
2. *Slots:* each layer's `node` is any UI, positioned by its own absolute content so the layers overlap in place.
3. *Motion only:* `view(t, props)` in `dim-the-rest.view.ts` gives each layer as a reveal (rise and opacity);
   `dimAt(t, i)` its dim, for a blur or scale of your own.
4. *Copy and edit:* the header lists the invariants. The layer type is `DimLayer` (it was `Layer`, which is now the
   audit's layer).

Each layer is positioned by its own content (absolute children), so they overlap in place.

**Variations.**
- *Face-on falloff (bookend):* one sharp row at the upper third; the rows beneath at `blur(i * 2.5px)` and
  `opacity 1 - i * 0.3`. Open and close the film on it, swapping the row's text and icon (0.3 s crossfade) to
  close the story ("New request from …" → "Request completed").
- *Alternating emphasis:* two cards swap which one is bright every second, to show the same record in two places
  (see [two-app-split](two-app-split.md)).
- *Modal over page:* the page dims to 0.35 under a modal; on submit the modal itself dims to 0.3 under a spinner.

**Pairs with.** [stream-in](stream-in.md), [menu-pop](menu-pop.md), [push-pull](push-pull.md).

**Seen in.** [Introducing Linear For Agents @ 0:03-0:05](https://www.youtube.com/watch?v=sbwOQV5zY34&t=3s), [0:08](https://www.youtube.com/watch?v=sbwOQV5zY34&t=8s), [0:13](https://www.youtube.com/watch?v=sbwOQV5zY34&t=13s) ·
[Introducing the Linear Salesforce integration @ 0:16-0:27](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=16s), [0:39-0:54](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=39s) ·
[Customer requests on projects and issues @ 0:13-0:14](https://www.youtube.com/watch?v=plk98O3JUA8&t=13s) and [0:47-0:49](https://www.youtube.com/watch?v=plk98O3JUA8&t=47s) (the bookend row) ·
[Introducing Pulse @ 0:24-0:26](https://www.youtube.com/watch?v=mcWS9yiGzog&t=24s).