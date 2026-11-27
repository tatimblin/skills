# Rolling word

![Rolling word: start, middle, end](img/rolling-word.webp)

*Guide.* Yellow: the fixed prefix. Red: the last word, cycling.

Text & titles · shot: `assets/shots/rolling-word.tsx` (`RollingWord`)

**Looks like.** A centred line with a fixed grey prefix ("Open in", "Agents for") and a white last word that
cycles through options: the outgoing word lifts 8 px and fades out with a blur, the incoming one rises from below
and sharpens, and the line re-centres smoothly as the word's width changes. About a second per word.

**Use when.** Breadth without showing each one: integrations, use cases, scopes ("projects" → "teams" →
"company").

| Parameter | Default | Range and notes |
|---|---|---|
| hold per word | 1.1 s | 1-1.3 s |
| swap | 0.3 s: ±8 px, blur 4 → 0, opacity | `bezier(0.16, 1, 0.3, 1)` |
| prefix | `#8a8f98` (60-70%) | the rolling word white |
| size | 6% of frame height, weight 500 | |
| width | measured or estimated per word, interpolated | |

```tsx
import { RollingWord } from './kit/shots/rolling-word';

<Sequence durationInFrames={3.3 * fps}>
  <RollingWord prefix="Built for" words={['teams', 'projects', 'everyone']} every={1.1} />
</Sequence>
```

**Customize.**
1. *Props:* `start` and `every` (shot-clock seconds), `rise` (px in and out), `creep` (px/s the held word keeps
   rising, so no word is parked at a cut), `widths` (measured em widths), `size`, `lead` (1 s), `clock`.
2. *Slots:* `prefix` is any node; `words` are strings (their widths drive the re-centring).
3. *Motion only:* `view(t, props)` in `rolling-word.view.ts` gives each word as a reveal layer and the entry `p`
   that drives the slot's width.
4. *Copy and edit:* every word moves one way (up) for its whole life; the header lists the invariants.

**Variations.**
- *Prefix fixed:* left-align the line at a fixed x so the prefix never moves (both seen).
- *Phrase run:* whole phrases replace each other in one spot ("Log bugs" → "Capture feature requests" →
  "Share feedback"), outgoing blurring 0 → 8 px while incoming sharpens, 1-1.5 s each.
- *Under the mark:* the rolling line sits under the product mark as the end card's last beat.
- *Logo carousel:* the same swap with partner logos instead of words.

**Pairs with.** [word-reveal](word-reveal.md), [end-card](end-card.md), [macro-detail](macro-detail.md).

**Seen in.** [Deeplink to AI coding tools @ 0:09-0:18](https://www.youtube.com/watch?v=Cz52m0vRggk&t=9s) ·
[Cursor cloud agents for Linear @ 0:33-0:37](https://www.youtube.com/watch?v=1h_KVdzL7jE&t=33s) (under the mark) ·
[Introducing Pulse @ 0:22-0:23](https://www.youtube.com/watch?v=mcWS9yiGzog&t=22s) (last-word swap) ·
[Introducing Linear For Agents @ 0:25-0:26](https://www.youtube.com/watch?v=sbwOQV5zY34&t=25s) ·
[Introducing the Linear Salesforce integration @ 0:11-0:14](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=11s) (phrase runs).