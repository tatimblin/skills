# Converging strands

![Converging strands: start, middle, end](img/converging-strands.webp)

*Guide.* Red: the strands drawing in and converging. Blue: the one output line. Yellow: labels and the marker. Grey: the tilted panel and its slab edge.

Diagrams & abstract · shot: `assets/shots/converging-strands.tsx` (`ConvergingStrands`)

**Looks like.** Dozens of thin white curves branch in from the left and converge into one line that ends at a
marker ("LAUNCH v1.5"). Tiny labelled squares (item ids) float near the strand origins and drift a little faster
than the strands, which gives parallax. It all lies on a dark rounded panel with a mono-caps header, tilted back,
with strong depth of field.

**Use when.** Aggregation stories: many inputs becoming one output (work into a release, signals into a
decision, sources into an answer).

| Parameter | Default | Range and notes |
|---|---|---|
| strands | 40 | 20-80, stroke 1 px, `rgba(255,255,255,.35)` |
| draw | 1.2 s per strand, 0.067 s stagger | on the shot clock: mid-draw at the cut, or already drawn and drifting |
| convergence | 72% across, 50% down | right of centre |
| plane | rotateX 30°, rotateY -15°, rotateZ -8° | wide: rotateX 55° |
| label parallax | 1.3× the strand drift | each label its own rate, ±15% |

```tsx
import { ConvergingStrands } from './kit/shots/converging-strands';

<Sequence durationInFrames={4 * fps}>
  <DepthOfField at={52} band={20}>
    <ConvergingStrands labels={['ENG-2041', 'ENG-2107', 'ENG-2188']} marker="LAUNCH v1.5" header="RELEASE 1.5" />
  </DepthOfField>
</Sequence>
```

**Customize.**
1. *Props:* `count`, `start`, `stagger` and `draw` (shot-clock seconds: with the defaults the field is mid-draw at
   the cut), `outAt`/`outFor` (the output line), `drift` (px/s, constant) and `parallax` (the labels' rate over
   it), `meet` (the convergence point), `seed`, `lead`, `seconds`, `clock`; `stroke`, `outStroke`, `panel`,
   `depth` for the look.
2. *Slots:* `labels` with `renderLabel`, `marker` and `header` take any node.
3. *Motion only:* `view(t, props)` in `converging-strands.view.ts` gives the panel's drift, each label's own
   parallax, and how far each strand and the output line have drawn; `strands()` gives the seeded field.
4. *Copy and edit:* the panel's drift is linear and unclamped; each label keeps its own rate (equal rates move as
   one); the headers list the invariants.

`rand(seed)` (path.ts) keeps the strand field identical on every frame and every render.

**Variations.**
- *Continuous:* no end marker; new strands keep entering (stagger by frame, loop the indices) to show a
  continuous process versus a scheduled one.
- *Variants:* three panels with different headers in a [depth stack](depth-stack.md).
- *Macro:* hard cut to a very close crop of one bundle, rotateZ -10°, heavy DOF.

**Pairs with.** [depth-stack](depth-stack.md), [depth-of-field](depth-of-field.md), [terminal-title](terminal-title.md).

**Seen in.** [Introducing Linear Releases @ 0:00-0:09](https://www.youtube.com/watch?v=6dIwFoQ0eVg&t=0s), [0:16-0:21](https://www.youtube.com/watch?v=6dIwFoQ0eVg&t=16s) (Apr 2026; status chips "● SCHEDULED RELEASE" green and "● CONTINUOUS RELEASE" blue are the only colour).