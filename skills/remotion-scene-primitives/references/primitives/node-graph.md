# Tilted node graph

![Tilted node graph: start, middle, end](img/node-graph.webp)

*Guide.* Blue: node pills, sharpening as the drift brings them into the band. Red: connectors drawing between them. Yellow: types and values.

Diagrams & abstract · shot: `assets/shots/node-graph.tsx` (`NodeGraph`)

**Looks like.** The data model as a graph: entity cards and typed node pills (a small mono-caps type label like
`TEAM` or `PROJECT` above an outlined pill holding the value) joined by thin connectors with rounded corners. It
overflows the frame in every direction on a strongly tilted plane that drifts diagonally past a narrow focus
band; nodes fade up as they reach the band, far nodes stay blurred and dim.

**Use when.** What the AI "knows", how entities relate, intelligence and relationship features.

| Parameter | Default | Range and notes |
|---|---|---|
| plane | rotateX 35°, rotateY -15°, rotateZ -10° | |
| drift | lower-left → upper-right, 6-8 s, linear | plus a 5% push; never eased from rest |
| nodes visible | 8-15 | dense |
| far nodes | blur 10 px, opacity 0.3 | |
| edges | 1 px `rgba(255,255,255,.25)`, rounded elbows | draw on as their nodes appear |
| colour | monochrome; tiny dots on pills only | |

```tsx
import { NodeGraph, type GNode } from './kit/shots/node-graph';

const nodes: GNode[] = [{ id: 'a', type: 'TEAM', value: 'Platform', x: 300, y: 300 }, /* … */];
<Sequence durationInFrames={6 * fps}>
  <DepthOfField at={50} band={18}>
    <NodeGraph nodes={nodes} edges={[['a', 'b'], ['b', 'c']]} />
  </DepthOfField>
</Sequence>
```

**Customize.**
1. *Props:* `nodes` and `edges`, `from`/`to` (the camera at clock 0 and on the last frame, linear), `sweep` (the
   band's position along x + y at clock 0 and on the last frame; with the defaults a node is mid-fade at the cut),
   `soft`, `width`/`height` of the plane, `lead`, `seconds`, `clock`; `stroke`, `blur`, `perspective`.
2. *Slots:* `renderNode(node, seen)` draws each node: pills by default, whole entity cards if you like.
3. *Motion only:* `view(t, props)` in `node-graph.view.ts` gives the camera and each node's and edge's progress;
   `seenAt()` is exported.
4. *Copy and edit:* the drift is linear and unclamped (never eased from rest at frame 0); the headers list the
   invariants.


Layer a [focus band](depth-of-field.md) over it for the lens look; the per-node blur already reads as depth.

**Variations.** Swap pills for whole entity cards at the centre; light one path through the graph (edges along it
brighten to 80% in sequence) to show a specific inference.

**Pairs with.** [depth-of-field](depth-of-field.md), [depth-dolly](depth-dolly.md), [menu-pop](menu-pop.md)
(explain-why).

**Seen in.** [Product Intelligence @ 0:09-0:16](https://www.youtube.com/watch?v=rGvQ_rnCmyc&t=9s).