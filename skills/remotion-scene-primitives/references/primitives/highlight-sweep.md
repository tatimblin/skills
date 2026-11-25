# Highlight sweep (parse, diff, select)

![Highlight sweep: start, middle, end](img/highlight-sweep.webp)

*Guide.* Blue: the message. Red: highlight bars wiping in behind the marked phrases, one after another. Yellow: text.

Reveals & streams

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
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export type Run = { text: string; mark?: boolean };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** A sentence whose marked runs get a highlight bar, one after another from `start` seconds. */
export const ParseHighlight: React.FC<{ runs: Run[]; start?: number; stagger?: number; color?: string }> = ({
  runs, start = 0.4, stagger = 0.3, color = 'rgba(255,255,255,0.15)',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let k = 0;
  return (
    <span style={{ color: '#f2f2f3' }}>
      {runs.map((r, i) => {
        if (!r.mark) return <span key={i}>{r.text}</span>;
        const s = (start + k++ * stagger) * fps;
        const p = interpolate(frame, [s, s + 0.3 * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
        return (
          <span key={i} style={{ position: 'relative', display: 'inline-block' }}>
            <span
              style={{
                position: 'absolute', inset: '-0.08em -0.15em', borderRadius: 4, background: color,
                scale: `${p} 1`, transformOrigin: 'left center',
              }}
            />
            <span style={{ position: 'relative' }}>{r.text}</span>
          </span>
        );
      })}
    </span>
  );
};
```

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