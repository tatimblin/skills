# Depth dolly (flying through fragments)

![Depth dolly: start, middle, end](img/depth-dolly.webp)

*Guide.* Yellow: floating fragments, blurred by distance from the focal plane as the camera flies in. Blue: node boxes; red: each node as it lights in turn.

Diagrams & abstract · shot: `assets/shots/depth-dolly.tsx` (`DepthDolly`)

**Looks like.** After a question is sent, the camera moves forward through layered planes of floating fragments:
tiny grey code snippets, identifiers, and flowchart node boxes (1 px grey border, mono caps). Nodes light up in
sequence to suggest the path the reasoning took; the last one flips to a white fill. Blur grows with distance
from the focal plane, and the nearest layers slide out past the lens.

**Use when.** Visualising "how it figured it out" between the prompt and the answer; an abstract interlude.

| Parameter | Default | Range and notes |
|---|---|---|
| layers | 4 at z = 0, -300, -600, -900 px | 3-5 |
| dolly | +400 px over 8 s, linear, unclamped | slight lateral drift; fragments float 6-10 px/s each |
| perspective | 900 px | |
| blur | abs(z + camZ - focusZ) / 80 px | |
| node lights | every 0.7 s, border and text 40% → 100% | |

```tsx
import { DepthDolly, type Frag } from './kit/shots/depth-dolly';

const frags: Frag[] = [{ text: 'auth.ts:42', x: -300, y: 80, z: -300 }, { text: 'READ CONTEXT', x: -420, y: -120, z: -300, node: true }, /* … */];
<Sequence durationInFrames={5 * fps}>
  <DepthDolly frags={frags} travel={520} focusZ={-150} />
</Sequence>
```

**Customize.**
1. *Props:* `frags`, `travel` and `lateral` (px over clock 0 → the last frame, linear and unclamped), `focusZ`,
   `perspective`, `float` (each fragment's own drift, px/s), `lightAt`/`every`/`light` (node lights on the shot
   clock; with the defaults the first is lighting at the cut), `lead`, `seconds`, `clock`, `blurPer`.
2. *Slots:* `renderFrag(frag, lit)` draws each fragment: mono text and boxed nodes by default, any node.
3. *Motion only:* `view(t, props)` in `depth-dolly.view.ts` gives the camera (x the lateral drift, zoom the
   dolly), each fragment's float and each node's light; `camAt()` gives the dolly in px.
4. *Copy and edit:* the dolly never clamps (the old version started from rest and parked at `seconds`); every
   fragment floats on its own; the headers list the invariants.

Keep `filter` on each fragment, not on the `preserve-3d` parent (a parent filter flattens the scene).

**Variations.**
- *Concentric ring field:* thin broken arcs (`strokeDasharray` gaps) centred on black with faint specks, radius
  growing 15% and rotating 0.05°/frame: an abstract opener or a stage backdrop.
- *Final node:* the last node's fill goes white and its text black ("SENT") just before the cut to the answer.

**Pairs with.** [prompt-type-send](prompt-type-send.md), [macro-detail](macro-detail.md) (the hero line answer),
[node-graph](node-graph.md).

**Seen in.** [Introducing Code Intelligence @ 0:09-0:17](https://www.youtube.com/watch?v=eKDf7I0TYpg&t=9s) ·
[Introducing coding sessions @ 0:05-0:25](https://www.youtube.com/watch?v=rZk0QrxPpw8&t=5s) (ring field).