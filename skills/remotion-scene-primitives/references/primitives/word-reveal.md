# Word-by-word headline

![Word-by-word headline: start, middle, end](img/word-reveal.webp)

*Guide.* Yellow: words that have landed. Red: the word rising into place now.

Text & titles · shot: `assets/shots/word-reveal.tsx` (`WordReveal`)

**Looks like.** A centred sentence whose words come up left to right: each goes from dim to full white in a
quarter second, an eighth of a second after the one before. The livelier version, for shorts, has each word rise,
scale from 0.9 and sharpen out of a blur on a spring.

**Use when.** A feature headline between demo beats; the line under a hero shot in a vertical short.

| Parameter | Default | Range and notes |
|---|---|---|
| per word | 0.25 s | opacity 0.25 → 1 (dim style) or 0 → 1 (rise style) |
| stagger | 0.12 s | 4 frames at 30 fps; 5 at 30 fps for the rise style |
| rise style | spring `{damping: 18}`, rise 60 px, blur 10 → 0, scale 0.9 → 1 | |
| size | 5% of height (16:9); 7-8% of width (9:16) | weight 500 |

```tsx
import { WordReveal } from './kit/shots/word-reveal';

<Sequence durationInFrames={1.5 * fps}>
  <WordReveal text="One idea per beat, and the rest just happens." variant="dim" start={0.5} />
</Sequence>
```

**Customize.**
1. *Props:* `start` and `stagger` (shot-clock seconds; by default the line is part-way through at the cut;
   `lead={0}` when the first word is the beat), `variant` ('dim' or 'rise'; rise is now critically damped, no dip
   after landing), `size`, `lead`, `clock`.
   If you pass `lead={0}`, name the one thing the viewer must see begin; everything else in the shot keeps the
   default lead.
2. *Slots:* `text` is split on spaces; `word(w, i, p)` styles one word (the payoff in the product's colour).
3. *Motion only:* `view(t, props)` in `word-reveal.view.ts` gives each word's arrival as a reveal layer.
4. *Copy and edit:* one arrival per word; the header lists the invariants.

In the dim style the whole line is laid out (at 25%) from the first frame, so nothing reflows.

**Variations.** End with a last-word swap ([rolling-word](rolling-word.md)); give one word the accent colour
only if that colour is the product's own; a grey sub-line fades and rises 24 px, 0.6 s after the last word.

**Pairs with.** [rolling-word](rolling-word.md), [tilted-plane](tilted-plane.md) (a short's headline under the plane).

**Seen in.** [Introducing Pulse @ 0:07-0:10](https://www.youtube.com/watch?v=mcWS9yiGzog&t=7s) (dim, light theme). The rise style is from a built vertical short.