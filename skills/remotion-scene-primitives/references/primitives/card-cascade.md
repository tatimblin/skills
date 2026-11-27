# Exploded card cascade

![Exploded card cascade: start, middle, end](img/card-cascade.webp)

*Guide.* Red: passing cards travelling up and tumbling. Blue: the last card, easing to near face-on. Yellow: the text layer; grey: the chips layer and each card's slab edge.

Camera & planes · shot: `assets/shots/card-cascade.tsx` (`CardCascade`)

**Looks like.** Product cards (one per project, plan, environment or profile) travel up through 3D space one after another,
each tumbling at its own angle. Each card starts split into two or three depth layers (header, body, chips)
that converge as it passes; one and a half to two cards are on screen at once. The last card settles near
face-on and hands off to the tagline (or, in a teaser, keeps travelling: *No settle*, below).

**Use when.** "One of these per X": showing variety plus structure without reading every field.

| Parameter | Default | Range and notes |
|---|---|---|
| card width | 50% of frame | 45-55% |
| travel | y +600 → -700, x +300 → -200 px | constant speed for passing cards |
| per-card angles | rotateY -10 to -30°, rotateX 5-15°, rotateZ 0 to +30° | vary per card |
| explode | layers 60-120 px apart in z → 0 | a decay from the card's start (τ 0.6 s), full speed at once |
| stagger | 2.7 s | about 1 s overlap |
| last card | `approach()` τ 1.1 s to centre plus a creep, turning toward rotateY -5° | no exit, never at rest |

```tsx
import { CardCascade } from './kit/shots/card-cascade';

<Sequence durationInFrames={8 * fps}>
  <CardCascade
    cards={[
      { layers: [<Face key="f" />, <Text key="t" />, <Chips key="c" />], ry: -24, rz: 18 },
      { layers: [<Face key="f" />, <Text key="t" />, <Chips key="c" />], ry: -20, rz: 10 },
    ]}
  />
</Sequence>
```

**Customize.**
1. *Props:* per card `ry`/`rz`; `stagger` and `travel` (shot-clock seconds: frame 0 is `lead`, 1 s, so the first
   card is already a second up the frame), `tau` and `creep` (the last card's slow-down, which never stops),
   `depth` (slab thickness), `width`, `perspective`, `clock`.
2. *Slots:* each card's `layers`: layer 0 its face, later ones its text and chips (transparent around them).
3. *Motion only:* `view(t, props)` in `card-cascade.view.ts` gives each card's layer; `progress()` and
   `explodeAt()` its travel and how far its layers are apart.
4. *Copy and edit:* cards travel unclamped (still rising from below before their turn) and the last card never
   eases to rest; the header lists the invariants.

Layer 0 is the card's face (charcoal, 1 px top highlight); later layers are its text and chips, transparent around
them. `depth` stacks 1 px slices behind the face, a bright rim then a body darkening to the back, so each card
reads as a physical card with an edge as it turns, not paper (the kit's version is `assets/Slab.tsx`). The card
div keeps `transform-style: preserve-3d`; a `filter` or `opacity < 1` on it flattens the slab away.

**Variations.**
- *No settle:* the last card keeps travelling and fades under the title instead of easing to face-on
  ([end-card](end-card.md), *Title over the last shot*).
- *Close and far:* add `blur(4-8px)` to a card while it is closest to the lens (early in its pass) and drop farther
  cards to opacity 0.5-0.7 (both flatten the slab, so only on cards too small or too far for the edge to read). Exit into [lift-to-tagline](lift-to-tagline.md).

**Pairs with.** [lift-to-tagline](lift-to-tagline.md), [end-card](end-card.md).

**Seen in.** [Coding environment updates @ 0:00-0:10](https://www.youtube.com/watch?v=G2GCo77h5is&t=0s) (web app → Go backend → data service), the newest example of a cut-free product section.