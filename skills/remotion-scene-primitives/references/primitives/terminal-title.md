# Terminal type-on title

![Terminal type-on title: start, middle, end](img/terminal-title.webp)

*Guide.* Yellow: the mono caps. Red: the block cursor typing them.

Text & titles · kit: `assets/TypeOn.tsx`

**Looks like.** Mono caps typed at the centre of a black frame with a solid block cursor: `R█` → `RELEASES█`.
It holds, clears in one frame to `█`, and types again: `AVAILABLE NOW█`. Then the lockup. A developer-voice
alternative to the sans title card. Variants: a sans title with an underscore cursor, a small availability line
typed under a headline, or the URL typed as the last card of a long film.

**Use when.** Developer tools and technical features (an API, a CLI, an SDK); the product-name and availability
reveal before the lockup. For other products the sans [title card](title-card.md) is the default.

| Parameter | Default | Range and notes |
|---|---|---|
| speed | 11 chars/s | 10-12 titles; 12-20 a URL |
| cursor | block `0.6em × 1em`, solid while typing, 2 Hz blink idle | |
| hold | 1 s after each line | |
| clear | instant (one frame) | |
| type | mono caps 4.5% of height, 0.12em tracking | |

```tsx
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

/** Types each line in turn, holds it `hold` s, then clears instantly before the next. */
export const TerminalTitle: React.FC<{ lines: string[]; cps?: number; hold?: number; start?: number }> = ({ lines, cps = 11, hold = 1, start = 0.3 }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const t = frame / fps - start;
  // Find the line on screen now: each takes its typing time plus the hold.
  let begin = 0;
  let i = 0;
  while (i < lines.length - 1 && t >= begin + lines[i].length / cps + hold) {
    begin += lines[i].length / cps + hold;
    i++;
  }
  const local = t - begin;
  const n = Math.max(0, Math.min(lines[i].length, Math.floor(local * cps)));
  const typing = n > 0 && n < lines[i].length;
  const cursorOn = t >= 0 && (typing || Math.floor(local * 4) % 2 === 0);
  // A fixed-width box (mono cell 0.6em + 0.12em tracking) so the text grows from a fixed left edge.
  const cols = Math.max(...lines.map((l) => l.length)) + 1;
  return (
    <AbsoluteFill style={{ background: '#000', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: `${cols * 0.72}em`, fontFamily: "'JetBrains Mono', monospace", fontSize: height * 0.045, letterSpacing: '0.12em', color: '#f2f2f3', whiteSpace: 'pre' }}>
        {lines[i].slice(0, n)}
        <span style={{ display: 'inline-block', width: '0.6em', height: '1em', verticalAlign: '-0.12em', background: '#f2f2f3', opacity: cursorOn ? 1 : 0 }} />
      </div>
    </AbsoluteFill>
  );
};
```

The box is as wide as the longest line, centred, and the text is left-aligned inside it, so each line grows
rightward from a fixed point; re-centring on every key looks jittery.

**Variations.**
- *Underscore cursor on sans:* `Relevant code paths_` as a chapter title.
- *Typed URL end card:* `yourproduct.com/feature` small (4% of height), held 10 s over a faint warm floor glow
  (`radial-gradient(ellipse at 50% 110%, rgba(255,200,140,.15), transparent 60%)`) at the end of a long film.
- *Sub-line:* a headline holds while "Available soon in …" types beneath it.

**Pairs with.** [end-card](end-card.md), [converging-strands](converging-strands.md), [terminal-reveal](terminal-reveal.md).

**Seen in.** [Introducing Linear Releases @ 0:22-0:26](https://www.youtube.com/watch?v=6dIwFoQ0eVg&t=22s) ·
[Introducing Code Intelligence @ 0:18](https://www.youtube.com/watch?v=eKDf7I0TYpg&t=18s) (underscore) ·
[Announcing Linear Reviews @ 0:16-0:19](https://www.youtube.com/watch?v=4r8YmQ6lfLo&t=16s) (sub-line) ·
[Introducing coding sessions @ 6:50-7:05](https://www.youtube.com/watch?v=rZk0QrxPpw8&t=410s) (URL card).