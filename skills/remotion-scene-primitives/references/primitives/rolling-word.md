# Rolling word

![Rolling word: start, middle, end](img/rolling-word.webp)

*Guide.* Yellow: the fixed prefix. Red: the last word, cycling.

Text & titles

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
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * `widths` are each word's rendered width in em; pass measured values (measureText from @remotion/layout-utils)
 * for exact re-centring, or let the 0.56 em-per-character estimate do.
 */
export const RollingWord: React.FC<{ prefix: string; words: string[]; every?: number; widths?: number[] }> = ({ prefix, words, every = 1.1, widths }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const size = height * 0.06;
  const i = Math.min(words.length - 1, Math.floor(frame / (every * fps)));
  const local = frame - i * every * fps;
  const p = i === 0 ? 1 : interpolate(local, [0, 0.3 * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const w = (k: number) => (widths?.[k] ?? words[k].length * 0.56) * size;
  const width = i === 0 ? w(0) : w(i - 1) + (w(i) - w(i - 1)) * p;
  const word = (k: number, enter: boolean) => {
    const q = enter ? p : 1 - p;
    return (
      <span key={k} style={{ position: 'absolute', left: 0, whiteSpace: 'nowrap', opacity: q, filter: `blur(${(1 - q) * 4}px)`, translate: `0px ${(enter ? 1 : -1) * (1 - q) * 8}px` }}>
        {words[k]}
      </span>
    );
  };
  return (
    <AbsoluteFill style={{ background: '#000', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', gap: size * 0.28, fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: size, letterSpacing: '-0.015em' }}>
        <span style={{ color: '#8a8f98' }}>{prefix}</span>
        <span style={{ position: 'relative', display: 'inline-block', width, height: size * 1.2, color: '#f2f2f3' }}>
          {i > 0 && p < 1 ? word(i - 1, false) : null}
          {word(i, true)}
        </span>
      </div>
    </AbsoluteFill>
  );
};
```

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