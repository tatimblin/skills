# Chat on black (blur-in replies)

![Chat on black: start, middle, end](img/chat-stream.webp)

*Guide.* Blue: the person's message. Red: the replies, each arriving as a blurred ghost while the stack eases up. Yellow: text.

Reveals & streams

**Looks like.** A bare chat column, no window, no sidebar, no backdrop, face-on and still, on near-black with lots
of negative space. Each new reply first appears as a dim, blurred ghost, then sharpens, while the stack eases up
to keep the newest message at the same height. Three near-identical replies, about 3 s apart, prove that the
thing keeps working on its own. The newest film in the set is this plain.

**Use when.** Messaging and chat features, chat integrations, support inboxes, automations that post repeatedly,
any "it keeps working" story.
Pick this *or* the tilted look for a film, not both in one scene.

| Parameter | Default | Range and notes |
|---|---|---|
| reply entry | blur 12 → 0 px, opacity 0.3 → 1 over 0.7 s | `bezier(0.16, 1, 0.3, 1)` |
| stack push | 0.6 s | `bezier(0.65, 0, 0.35, 1)` |
| cadence | one reply per 3 s | repeat 3× |
| column | left or upper two-thirds | message text ≈ 2.5% of frame height |
| exit | whole chat dims to black over 0.7 s | |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export type Msg = { at: number; height: number; node: React.ReactNode };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Messages arrive at `at` seconds; the stack moves so the newest message's top sits at `anchor` px. */
export const ChatStream: React.FC<{ messages: Msg[]; anchor?: number; gap?: number }> = ({ messages, anchor = 420, gap = 28 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const top = 120; // the column's top edge in the frame, px
  const tops = messages.map((_, i) => messages.slice(0, i).reduce((s, m) => s + m.height + gap, 0));
  // The scroll that puts message i's top at `anchor`; each arrival eases from the last target to its own.
  const target = (i: number) => (i < 0 ? 0 : Math.max(0, top + tops[i] - anchor));
  const offset = messages.reduce(
    (sum, m, i) =>
      sum +
      interpolate(frame, [m.at * fps, (m.at + 0.6) * fps], [0, target(i) - target(i - 1)], {
        ...clamp,
        easing: Easing.bezier(0.65, 0, 0.35, 1),
      }),
    0,
  );
  return (
    <AbsoluteFill style={{ background: '#0b0c0d' }}>
      <div style={{ position: 'absolute', left: 160, top, width: 1100, translate: `0px ${-offset}px` }}>
        {messages.map((m, i) => {
          const p = interpolate(frame, [m.at * fps, (m.at + 0.7) * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
          if (frame < m.at * fps) return null;
          return (
            <div key={i} style={{ position: 'absolute', top: tops[i], height: m.height, opacity: 0.3 + 0.7 * p, filter: `blur(${(1 - p) * 12}px)` }}>
              {m.node}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
```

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