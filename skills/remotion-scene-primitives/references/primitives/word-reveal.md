# Word-by-word headline

![Word-by-word headline: start, middle, end](img/word-reveal.webp)

*Guide.* Yellow: words that have landed. Red: the word rising into place now.

Text & titles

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
import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';

/** `variant` 'dim' brightens words in place; 'rise' springs each word up out of a blur. */
export const WordReveal: React.FC<{ text: string; start?: number; stagger?: number; variant?: 'dim' | 'rise'; size?: number }> = ({
  text, start = 0, stagger = 0.12, variant = 'dim', size = 56,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(' ');
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: `0 ${size * 0.26}px`, fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: size, letterSpacing: '-0.015em', color: '#f2f2f3' }}>
      {words.map((w, i) => {
        const p = spring({ frame: frame - (start + i * stagger) * fps, fps, config: { damping: variant === 'rise' ? 18 : 200 }, durationInFrames: variant === 'dim' ? 0.25 * fps : undefined });
        const style: React.CSSProperties =
          variant === 'dim'
            ? { opacity: 0.25 + 0.75 * p }
            : { opacity: p, translate: `0px ${(1 - p) * 60}px`, scale: 0.9 + 0.1 * p, filter: `blur(${(1 - p) * 10}px)` };
        return (
          <span key={`${w}-${i}`} style={style}>
            {w}
          </span>
        );
      })}
    </div>
  );
};
```

In the dim style the whole line is laid out (at 25%) from the first frame, so nothing reflows.

**Variations.** End with a last-word swap ([rolling-word](rolling-word.md)); give one word the accent colour
only if that colour is the product's own; a grey sub-line fades and rises 24 px, 0.6 s after the last word.

**Pairs with.** [rolling-word](rolling-word.md), [tilted-plane](tilted-plane.md) (a short's headline under the plane).

**Seen in.** [Introducing Pulse @ 0:07-0:10](https://www.youtube.com/watch?v=mcWS9yiGzog&t=7s) (dim, light theme). The rise style is from a built vertical short.