# Highlight sweep (parse, diff, select)

![Highlight sweep: start, middle, end](img/highlight-sweep.webp)

*Guide.* Blue: the message. Red: highlight bars wiping in behind the marked phrases, one after another. Yellow: text.

Reveals & streams · shot: `assets/shots/highlight-sweep.tsx` (`ParseHighlight`)

**Looks like.** Translucent bars wipe in left to right behind text, one after another. Three uses of one move:
key phrases in a message light up as the agent reads them; removed and added lines of code get red and green bars
while the camera drifts down the file; a block of list rows gets a selection wash with an avatar popping on each.

**Use when.** Showing comprehension (the agent extracting from a message), search matches, code review, bulk
actions.

| Parameter | Default | Range and notes |
|---|---|---|
| wipe | 0.3 s per bar | 0.3-0.4 s, `bezier(0.16, 1, 0.3, 1)` |
| stagger | 0.3 s phrases | 0.7 s diff lines; 0.05 s selection rows |
| parse colour | `rgba(255,255,255,.15)` | grey, never a brand colour |
| diff colours | removed `rgba(255,70,90,.22)`, added `rgba(60,200,120,.22)` | |
| selection | `rgba(accent, .22)` | the product's own selection colour |

```tsx
import { ParseHighlight } from './kit/shots/highlight-sweep';

<ParseHighlight
  stagger={0.3}
  runs={[
    { text: 'Can you move the ' }, { text: 'billing export', mark: true },
    { text: ' to ' }, { text: 'Friday', mark: true }, { text: '?' },
  ]}
/>
```

**Customize.**
1. *Props:* `start` and `stagger` (shot-clock seconds), `wipe` (0.3 s), `color`, `lead` (1 s: the sweep is under
   way at the cut; `lead={0}` when the first bar is the beat), `clock`, `style`.
   If you pass `lead={0}`, name the one thing the viewer must see begin; everything else in the shot keeps the
   default lead.
2. *Slots:* `runs` are the text; `renderRun` draws a run yourself (a diff line, a code token, a selected row) with
   the bar still behind it.
3. *Motion only:* `view(t, props)` in `highlight-sweep.view.ts` gives each bar as a reveal whose `scale` is its
   wipe (0-1, origin left): use it for diff bars or selection washes.
4. *Copy and edit:* the header lists the invariants.

**Variations.**
- *Diff sweep:* each code line is a row with a full-width bar behind it (`scale: ${p} 1`, origin left), coloured
  by kind; stagger 0.7 s while a [tilted plane](tilted-plane.md) drifts down the file; end on a 2 s ease-in-out
  pull-back to the whole file and the primary button.
- *Selection wash:* rows tint to `rgba(accent, .22)` 0.05 s apart, checkboxes fill, an avatar springs
  `{damping: 14}` in at each row's end.
- *Stylised (teaser only):* neon syntax colours, a duplicated `blur(8px)` layer with `mix-blend-mode: screen`
  for bloom, an `feTurbulence` grain overlay at 6%.

**Pairs with.** [chat-stream](chat-stream.md), [stream-in](stream-in.md), [macro-detail](macro-detail.md).

**Seen in.** [Linear Agent for Slack @ 0:06-0:07](https://www.youtube.com/watch?v=n30quJeLoYg&t=6s) (parse) ·
[Announcing Linear Reviews @ 0:00-0:11](https://www.youtube.com/watch?v=4r8YmQ6lfLo&t=0s) (stylised diff) ·
[Introducing Linear Diffs @ 0:09-0:12](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=9s), [0:27-0:30](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=27s) (product diff) ·
[Introducing Linear For Agents @ 0:06-0:07](https://www.youtube.com/watch?v=sbwOQV5zY34&t=6s) (selection).