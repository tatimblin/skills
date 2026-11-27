# Chat on black (blur-in replies)

![Chat on black: start, middle, end](img/chat-stream.webp)

*Guide.* Blue: the person's message. Red: the replies, each arriving as a blurred ghost while the stack eases up. Yellow: text.

Reveals & streams · shot: `assets/shots/chat-stream.tsx` (`ChatStream`)

**Looks like.** A bare chat column, no window, no sidebar, no backdrop, face-on and still, on near-black with lots
of negative space. Each new reply first appears as a dim, blurred ghost, then sharpens, while the stack eases up
to keep the newest message at the same height. Three near-identical replies, about 3 s apart, prove that the
thing keeps working on its own. The last film observed (Trigger Loops from GitHub, Oct 2026) is this plain.

**Use when.** Messaging and chat features, chat integrations, support inboxes, automations that post repeatedly,
any "it keeps working" story.
Pick this *or* the tilted look for a film, not both in one scene.

| Parameter | Default | Range and notes |
|---|---|---|
| reply entry | blur 12 → 0 px, opacity 0.3 → 1 over 0.7 s | `bezier(0.16, 1, 0.3, 1)` |
| stack push | 0.6 s to each target, plus an 8 px/s drift | one monotone spline through the targets (carry ends), never eased to rest per reply |
| cadence | one reply per 3 s | repeat 3× |
| column | left or upper two-thirds | message text ≈ 2.5% of frame height |
| exit | whole chat dims to black over 0.7 s | |

```tsx
import { ChatStream } from './kit/shots/chat-stream';

<Sequence durationInFrames={8 * fps}>
  <ChatStream
    anchor={460}
    messages={[
      { at: 0, height: 160, node: <Bubble from="me">Watch the deploy and tell me when it's green</Bubble> },
      ...[0.8, 3.8, 6.8].map((at) => ({ at, height: 210, node: <Reply /> })), // shot-clock seconds
    ]}
  />
</Sequence>
```

**Customize.**
1. *Props:* `anchor` (where the newest message's top settles), `top`, `gap`, `entry` (0.7 s sharpen), `push`
   (0.6 s), `drift` (the stack's own slow climb, 8 px/s, so it never parks between replies), `lead` (1 s: the
   first reply is mid-entry at the cut; `lead={0}` when the first message appearing is the beat), `clock`, `left`,
   `width`, `background`.
   If you pass `lead={0}`, name the one thing the viewer must see begin; everything else in the shot keeps the
   default lead.
2. *Slots:* each message's `node` is any UI: a bubble, a card with an unfurl, a posted command.
3. *Motion only:* `view(t, props)` in `chat-stream.view.ts` gives the stack as an object layer (one carried move)
   and each message as a reveal (`opacity` 0.3 → 1; blur follows it).
4. *Copy and edit:* the header lists the invariants; the stack glides on a spline through the scroll targets, it
   never eases to each reply and stops.

Give each message its height (measure once in Studio, or compute from line count × line height) so the stack
never depends on runtime layout.

**Variations.**
- *Composer first:* the prompt types into the composer for up to 7 s (the longest beat), then is replaced in
  place by the posted message: avatar, name, timestamp, no slide. See [prompt-type-send](prompt-type-send.md).
- *Unfurl card:* under a reply, a 1 px bordered card (title, id, status, assignee) fades in 0.3 s after the text.
- *Mentions:* `@name` as a token with an accent-tinted background (`rgba(accent, .25)`), the only colour.

**Pairs with.** [prompt-type-send](prompt-type-send.md), [title-card](title-card.md), [end-card](end-card.md).

**Seen in.** [Trigger Linear Loops from GitHub @ 0:00-0:20](https://www.youtube.com/watch?v=pFrfBKiMCXQ&t=0s) (Oct 2026: composer 1-7 s, three replies 10-20 s, dim to black at 20 s) ·
[Linear Agent for Slack @ 0:08](https://www.youtube.com/watch?v=n30quJeLoYg&t=8s) (one reply, less blur).