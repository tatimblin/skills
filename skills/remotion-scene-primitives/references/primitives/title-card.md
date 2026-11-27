# Title card

![Title card: start, middle, end](img/title-card.webp)

*Guide.* Yellow: the line, resolving out of blur, holding, fading.

Text & titles · shot: `assets/shots/title-card.tsx` (`TitleCard`)

**Looks like.** One short line, centred on black, in a medium-weight grotesk at about 5% of frame height, sentence
case. It resolves out of a slight blur, holds a beat and a half, and fades. A chapter break ("Understand product
behaviour"), the benefit just before the end card ("The right environment for every session."), or the feature's
name. In diagram films it is mono caps in the upper third instead, dissolving over the next shot.

**Use when.** Between demo chapters; as the tagline before the lockup; to open a film quietly. The late-2026 chat
films skip mid-film cards entirely: use one only where a chapter really changes.

| Parameter | Default | Range and notes |
|---|---|---|
| size | 5.2% of frame height | 4-6%; taglines up to 7% on two lines |
| weight | 500 | never bold; tracking -0.015em |
| in | 0.4 s, blur 6 → 0, opacity 0 → 1 | `bezier(0.16, 1, 0.3, 1)` |
| hold | 1.5 s | 1-2 s |
| out | 0.4 s fade | or crossfade into the next shot |
| colour | `#f2f2f3`; second line `#8a8f98` | |

```tsx
import { TitleCard } from './kit/shots/title-card';

<Sequence durationInFrames={2 * fps}>
  <TitleCard text="Agents, in your inbox" sub="Now in beta" />
</Sequence>
```

**Exempt from cut-into-motion.** A card's start is the beat: it resolves out of black, so it begins at rest on
purpose and `lead` defaults to 0. The shot it dissolves out of still cuts in on motion.

**Customize.**
1. *Props:* `fade` (s), `blur` (px), `mono`, `seconds`, `lead`, `clock`.
2. *Slots:* `text` and `sub` take any nodes; `children` replaces the type entirely (a mark, a gradient line).
3. *Motion only:* `view(t, props)` in `title-card.view.ts` gives the card's opacity and blur.
4. *Copy and edit:* one fade each way, no movement; the header lists the invariants.

Needs a Sequence of at least 1 s (the fades need room). For a crossfade into the next shot, overlap the two
Sequences by the fade length and skip the black background.

**Variations.**
- *Two-tone:* the statement in white, the availability line in grey beneath; the second line fades in 0.4 s
  later while the first nudges up half a line (ease-out 0.4 s).
- *Gradient fill:* `background: linear-gradient(#fff, #9a9a9a); WebkitBackgroundClip: 'text'; color:
  'transparent'` for a top-lit line.
- *Giant kinetic title:* the feature name at 60% of frame height, glowing and out of focus, sliding past the
  lens at about half a frame-width per second so only fragments read. Once per film, right after the opener.
- *Stylised teaser:* a serif pun line on grainy dark grey with phosphor bloom and RGB fringing (three tinted
  copies offset ±2 px with `mix-blend-mode: screen`, offset 6 → 0 over 1 s) for "coming soon" teasers that
  should look unlike a feature launch. Then hard cut to the clean end card as a brand reset.

**Pairs with.** [end-card](end-card.md), [lift-to-tagline](lift-to-tagline.md), [blur-through](blur-through.md).

**Seen in.** [Introducing Code Intelligence @ 0:22](https://www.youtube.com/watch?v=eKDf7I0TYpg&t=22s), [0:29-0:30](https://www.youtube.com/watch?v=eKDf7I0TYpg&t=29s) ·
[Introducing Linear Releases @ 0:10-0:11](https://www.youtube.com/watch?v=6dIwFoQ0eVg&t=10s) (mono caps) ·
[Introducing Linear Diffs @ 0:45-0:47](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=45s) ·
[Coding environment updates @ 0:10-0:14](https://www.youtube.com/watch?v=G2GCo77h5is&t=10s) (tagline) ·
[Product Intelligence @ 0:30-0:35](https://www.youtube.com/watch?v=rGvQ_rnCmyc&t=30s) (two-tone) ·
[Introducing coding sessions @ 0:30-0:35](https://www.youtube.com/watch?v=rZk0QrxPpw8&t=30s) (kinetic) ·
[Announcing Linear Reviews @ 0:12-0:20](https://www.youtube.com/watch?v=4r8YmQ6lfLo&t=12s) (stylised).