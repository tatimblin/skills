# Focus follow (rack to the newest row)

![Focus follow: start, middle, end](img/focus-follow.webp)

*Guide.* Red: the newest row, always the sharp one at the anchor. Blue: older rows, going soft and dim as they scroll away.

Reveals & streams · shot: `assets/shots/focus-follow.tsx` (`FocusFeed`)

**Looks like.** A feed or timeline grows one row at a time, and the newest row is always the sharp one: the
content glides up so it lands in the focus band while older rows go soft, dim and scroll away. Attention stays on
"what just happened" with no cursor. A whole film can be one take of this.

**Use when.** Activity and progress feeds: an order's steps (placed → packed → shipped → delivered), a build
pipeline, an agent's actions (delegated → PR opened → merged), notifications. Use it for a feed that is the whole
point of the shot. In a teaser, prefer a band that holds while rows arrive inside it
([depth-of-field](depth-of-field.md)); a rack per row turns every row into a highlight.

| Parameter | Default | Range and notes |
|---|---|---|
| arrival interval | 1.2 s | 0.3-0.5 s list rows; 1-1.5 s meaningful events |
| scroll | one speed, `rowHeight / every` | row i reaches the anchor 0.3 s after it arrives; never an ease to each row |
| newest row at | 58% of frame height | 55-65% |
| older rows | blur +2 px and opacity -15% per step | floor at 40% opacity |
| row entry | opacity + rise 10 px; icon pops with spring `{damping: 12}` | |

```tsx
import { FocusFeed } from './kit/shots/focus-follow';

<Sequence durationInFrames={6 * fps}>
  <FocusFeed
    rowHeight={124}
    every={1.2}
    rows={steps.map((s) => <ActivityRow key={s.id} {...s} />)} // placed → packed → shipped → delivered
  />
</Sequence>
```

**Customize.**
1. *Props:* `rowHeight`, `start` and `every` (shot-clock seconds), `land` (seconds from a row's arrival to the
   anchor), `anchor` (0-1 of `frameHeight`: 1080, or 1920 for 9:16), `inset`, `lead` (1 s: the feed is already
   gliding and a row settling at the cut), `clock`, `background`.
2. *Slot:* `rows` are any nodes, one per event.
3. *Motion only:* `view(t, props)` in `focus-follow.view.ts` gives the feed as one object on one linear move and
   each row as a reveal; `rowState(t, i)` gives a row's arrival and age for your own blur or dim.
4. *Copy and edit:* the header lists the invariants; the feed glides at one speed, it never eases to each row and
   stops.

**Variations.**
- *Tilted one-take:* put the feed on a [tilted plane](tilted-plane.md) (yaw ±20°) inside a
  [focus band](depth-of-field.md) fixed at the anchor, and skip the per-row blur: the band does it.
- *Status ladder inside the feed:* the newest row is an [agent status](agent-status.md) line that becomes the
  real row when the work finishes.

**Pairs with.** [depth-of-field](depth-of-field.md), [stream-in](stream-in.md), [agent-status](agent-status.md).

**Seen in.** [Multi-agent workflow with Sentry and Cursor @ 0:00-0:31](https://www.youtube.com/watch?v=1xK4y43b01E&t=0s) (the whole film) ·
[GitHub Copilot agent for Linear @ 0:03-0:09](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=3s), [0:18-0:24](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=18s) ·
[Introducing Linear Agent @ 0:12-0:17](https://www.youtube.com/watch?v=mRql2VJ99gM&t=12s) ·
[Customer requests on projects and issues @ 0:39-0:45](https://www.youtube.com/watch?v=plk98O3JUA8&t=39s) ·
[Linear Agent for Slack @ 0:12-0:15](https://www.youtube.com/watch?v=n30quJeLoYg&t=12s).