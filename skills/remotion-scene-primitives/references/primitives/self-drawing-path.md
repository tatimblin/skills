# Self-drawing paths (trees, flows, outlines)

![Self-drawing paths: start, middle, end](img/self-drawing-path.webp)

*Guide.* Blue: the parent. Red: the stem and the elbows drawing themselves to each child. Yellow: rows.

Diagrams & abstract · shot: `assets/shots/self-drawing-path.tsx` (`TreeBuild`) · kit: `assets/SelfDrawingPath.tsx`

**Looks like.** Thin light-grey lines draw themselves between things. A flat list turns into a hierarchy: children
slide right, a stem draws down from the parent's icon, and rounded L-elbows draw out to each child. Or a
flowchart inside a generated document appears node by node, connectors drawing between them. Or a window
outline traces itself before its contents fade in.

**Use when.** Hierarchy and nesting, dependencies, a plan an agent produced, any "these are connected" beat.

| Parameter | Default | Range and notes |
|---|---|---|
| line | 1.5 px, `#8a8a8a` at 70% | white hairline for abstract films |
| children slide | 20 px right, 0.4 s ease-out, 0.05 s stagger | first |
| stem | 0.8 s ease-in-out | 0.6-1 s |
| elbows | 0.2 s each, 0.12 s stagger | radius 10 px |
| nodes (flow) | fade + scale 0.96 → 1, 0.5 s stagger | |

```tsx
import { TreeBuild } from './kit/shots/self-drawing-path';

<TreeBuild parent={<TeamRow name="Platform" />} items={teams.map((t) => <TeamRow key={t.id} {...t} />)} start={0.3} />
// any single path, on the same clock: <SelfDrawingPath d={d} start={1.2} duration={0.8} /> (assets/SelfDrawingPath.tsx)
```

**Customize.**
1. *Props:* `start` (shot-clock seconds of the indent; with the default lead the stem is mid-draw at the cut),
   `indent`, `slide` and `slideStagger`, `stem`, `elbow` and `elbowStagger`, `rowH`, `lead`, `clock`; `stroke`,
   `width`, `x` (the icon's centre), `r`, `reach`, `inset` for the drawing.
2. *Slots:* `parent` and `items` are any nodes: rows, teams, files.
3. *Motion only:* `view(t, props)` in `self-drawing-path.view.ts` gives each row's indent and how far the stem
   and each elbow have drawn.
4. *Copy and edit:* rows indent one after another (a stagger, so they never move as one); paths keep
   `pathLength={1}`; the headers list the invariants.

`pathLength={1}` normalises every path, so `strokeDasharray="1 1"` with `strokeDashoffset={1 - p}` draws any
shape without measuring it.

**Variations.**
- *Flow in a document:* dark rounded node boxes down a column on a steep plane (rotateX 50-55°, rotateZ -15°);
  each node fades/scales in, then the connector to the next draws.
- *Outline first:* a window or card drawn as a stroked `rect` (0.5 s), contents fading in after; with a
  `drop-shadow(0 0 6px #fff)` bloom it becomes the retro glowing-wireframe look.
- *Glyph:* the feature's icon traced as the film's last diagram beat, before the [end card](end-card.md).

**Pairs with.** [list-scroll](list-scroll.md), [node-graph](node-graph.md), [tilted-plane](tilted-plane.md).

**Seen in.** [Introducing Sub-teams @ 0:09-0:12](https://www.youtube.com/watch?v=nHYpVg3SAPk&t=9s), [0:13-0:27](https://www.youtube.com/watch?v=nHYpVg3SAPk&t=13s), [0:55-0:58](https://www.youtube.com/watch?v=nHYpVg3SAPk&t=55s) (tree) ·
[Introducing Linear Agent @ 0:30-0:35](https://www.youtube.com/watch?v=mRql2VJ99gM&t=30s) (flow in a PRD) ·
[OpenAI Codex agent @ 0:00-0:20](https://www.youtube.com/watch?v=JlhQD6GHT3g&t=0s) (outline-drawn windows) ·
[Loops in Linear @ 0:27-0:29](https://www.youtube.com/watch?v=_gBF27M7NHI&t=27s) (glyph).