# Stream-in (staggered rows, blur to sharp)

![Stream-in: start, middle, end](img/stream-in.webp)

*Guide.* Blue: the query. Red: result rows arriving blurred and low, settling sharp. Yellow: text.

Reveals & streams · shot: `assets/shots/stream-in.tsx` (`StreamList`) · kit: `assets/StreamIn.tsx`

**Looks like.** After a send, the result arrives a piece at a time: a header line, a sentence, then a list of
rows (search results, files, orders, issues, activity lines), each entering from slightly blurred, low and transparent to sharp. No bounce.
Code blocks appear whole, not typed.

**Use when.** The result of a query, an agent's output, any list that should feel produced rather than pasted.

| Parameter | Default | Range and notes |
|---|---|---|
| per item | 0.35 s | spring `{damping: 200}` or `bezier(0.16, 1, 0.3, 1)` |
| blur | 6 → 0 px | |
| rise | 8 → 0 px | 6-12 |
| stagger | 0.18 s list rows | 0.12-0.25 rows; 0.8-1.2 s blocks; 0.7-1.5 s events |
| skeleton first | 0.6 s shimmer | partner UIs only |

```tsx
import { StreamList } from './kit/shots/stream-in';

<StreamList rows={issues.map((x) => <IssueRow key={x.id} {...x} />)} stagger={0.18} />
// one row in its own layout: <StreamIn index={i} stagger={0.18}> (assets/StreamIn.tsx), same clock
```

**Customize.**
1. *Props:* `start` and `stagger` (shot-clock seconds), `rise`, `blur`, `lead` (1 s: the first rows have landed
   and the next is mid-flight at the cut; `lead={0}` when the stream's first row is the beat), `clock`, `gap`.
   If you pass `lead={0}`, name the one thing the viewer must see begin; everything else in the shot keeps the
   default lead.
2. *Slot:* `rows` are any nodes: issue rows, files, terminal lines, cards.
3. *Motion only:* `view(t, props)` in `stream-in.view.ts` gives each row's arrival as a reveal layer
   (`y` the rise left, `opacity` the arrival); `StreamIn` is the same curve for a single item.
4. *Copy and edit:* rows only fade and rise; the header lists the invariants.

Rows take their full height from the start (they only fade), so the layout never jumps. If the list grows past
the frame, scroll the container with [focus-follow](focus-follow.md).

**Variations.**
- *Skeleton first:* grey bars with a moving gradient
  (`background-position: ${-200 + frame * 8}px 0` on a `linear-gradient(90deg, #1a1b1e, #26272b, #1a1b1e)`
  sized 200%) for 0.6 s, then the real rows over them.
- *Blocks:* an agent reply as header → message → bullets → code block → activity lines, 0.8-1.2 s apart; earlier
  blocks dim (see [dim-the-rest](dim-the-rest.md)).
- *Collage pile-up (the problem opener):* small source cards (email, chat, ticket, each with a tiny mono tag like
  `0118 · EMAIL`) pop in at scattered positions, opacity plus scale 0.96 → 1 in 0.25 s, the interval shrinking
  from 1 s to 0.2 s so the pile accelerates into overload while the camera pulls 1.1 → 0.9 over 8 s. Precompute
  positions with `random(seed)`, never `Math.random()`.
- *Status icons pop:* a row's icon springs `{damping: 12}` 0.1 s after the row, the only overshoot allowed.

**Pairs with.** [prompt-type-send](prompt-type-send.md), [focus-follow](focus-follow.md),
[agent-status](agent-status.md), [tilted-plane](tilted-plane.md).

**Seen in.** [Introducing Linear Agent @ 0:12-0:17](https://www.youtube.com/watch?v=mRql2VJ99gM&t=12s) (13 issues) ·
[Introducing Linear Diffs @ 0:03-0:05](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=3s) ·
[Linear for Microsoft Teams @ 0:09-0:11](https://www.youtube.com/watch?v=dailmhIBBUI&t=9s) (skeleton → 3 issues) ·
[Introducing Linear For Agents @ 0:09-0:14](https://www.youtube.com/watch?v=sbwOQV5zY34&t=9s), [0:20-0:24](https://www.youtube.com/watch?v=sbwOQV5zY34&t=20s) (reply blocks) ·
[Customer requests on projects and issues @ 0:01-0:09](https://www.youtube.com/watch?v=plk98O3JUA8&t=1s) (collage) ·
[Cursor cloud agents for Linear @ 0:09-0:10](https://www.youtube.com/watch?v=1h_KVdzL7jE&t=9s).