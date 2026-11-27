# Type-only list scroll

![Type-only list scroll: start, middle, end](img/list-scroll.webp)

*Guide.* Blue: item chips; yellow: names. Red: one item, to follow the steady scroll up through the edge fades.

Reveals & streams · shot: `assets/shots/list-scroll.tsx` (`ListScroll`)

**Looks like.** A column of names with small tinted icon chips and no app chrome scrolls steadily up a black frame;
rows fade out through soft masks at the top and bottom. Groups are separated by a blank row. It reads as scale and
variety, not as UI.

**Use when.** Openers that show "many" (customers, teams, integrations, templates, files); a backdrop for a title.

| Parameter | Default | Range and notes |
|---|---|---|
| row type | 4% of frame height, medium sans | line gap 1.6× |
| speed | 50 px/s at 1080p | 40-60, linear |
| edge fade | 20% top and bottom | `mask-image` |
| column x | 18% of frame width | 10-25%, or centred-left |
| chip | 1.1× text height, rounded square | tinted icon on a darker tint |

```tsx
import { ListScroll } from './kit/shots/list-scroll';

<Sequence durationInFrames={8 * fps}>
  <ListScroll
    speed={50}
    items={[{ name: 'Design', color: '#3fb6a8' }, { name: 'Platform', color: '#8b7cf6' }, null, ...teams]}
  />
</Sequence>
```

**Customize.**
1. *Props:* `speed` (px/s), `loop`, `size` (row type px; 43 at 1080p), `left`, `top`, `lead` (1 s: already
   scrolling at the cut), `clock`, `background`.
2. *Slots:* `items` (null is a blank row between groups); `renderItem` draws an item yourself (avatars, file
   icons, team chips).
3. *Motion only:* `view(t, props)` in `list-scroll.view.ts` gives the list as one object on one linear move
   (unwrapped `y`; a loop wraps it by the list's height).
4. *Copy and edit:* the header lists the invariants; keep the mask on the full-frame container.

Rendering the list twice and wrapping the offset by its height makes the loop seamless. Chip colours here are
hex (`#3fb6a8`) so `${color}33` appends an alpha.

**Variations.** Rows arrive dim then brighten as they pass the middle (opacity from distance to centre); the list
turns into a hierarchy in place with [self-drawing-path](self-drawing-path.md) tree connectors.

**Pairs with.** [self-drawing-path](self-drawing-path.md), [title-card](title-card.md).

**Seen in.** [Introducing Sub-teams @ 0:01-0:09](https://www.youtube.com/watch?v=nHYpVg3SAPk&t=1s), [0:13-0:27](https://www.youtube.com/watch?v=nHYpVg3SAPk&t=13s).