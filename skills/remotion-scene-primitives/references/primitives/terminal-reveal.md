# Terminal reveal (a text screen, cell by cell)

![Terminal reveal: start, middle, end](img/terminal-reveal.webp)

*Guide.* Blue: block-art logo cells; yellow: text cells; red: the cells drawing in right now. Grey: window chrome and a rule.

Reveals & streams · kit: `assets/BlockGlyph.tsx`

**Looks like.** A terminal screen draws itself one character cell at a time on a scheduled path: the logo block
art fills in first, then each line sweeps left to right, the rules flash across, the prompt appears, and a person
types into it. Optionally each cell flickers through a scrambled glyph for 3 frames before settling. Not from the
studied films: a technique from a built CLI launch short, made to sit on a [tilted plane](tilted-plane.md).

**Use when.** The product is a CLI or a terminal-based tool, or the screen is captured as text (`tmux capture-pane
-ep`). For a web, desktop or mobile app the same beat ("the screen comes up") is a [stream-in](stream-in.md) of its
real rows on a tilted plane.

| Parameter | Default | Range and notes |
|---|---|---|
| cell grid | 13.2 × 34 px at fontSize 22 | any fractional grid; blocks are drawn as rects |
| sweep speed | 0.6-1.6 frames per cell | per row; logo cells 1-1.5 frames |
| scramble | 3 frames per cell | `null` for a quieter fade-in (age + 1) / 4 |
| typing | 4-5 frames per key, +3 after the first | one key click per character |
| caret | block, blinks every 15 frames | |

```tsx
import React from 'react';
import { random, useCurrentFrame } from 'remotion';

/** The frame each cell appears, or null for never. */
export type Schedule = (row: number, col: number) => number | null;
const GLYPHS = '01<>/\\{}[]=+*#%$&@!?';
// Block characters drawn as rects in a unit cell; see assets/BlockGlyph.tsx for the full table.
const BLOCKS: Record<string, [number, number, number, number][]> = { '█': [[0, 0, 1, 1]], '▀': [[0, 0, 1, 0.5]], '▄': [[0, 0.5, 1, 0.5]], '▌': [[0, 0, 0.5, 1]], '▐': [[0.5, 0, 0.5, 1]] };

export const TerminalReveal: React.FC<{ rows: string[]; schedule: Schedule; cell?: number; line?: number; fontSize?: number; scramble?: string | null }> = ({
  rows, schedule, cell = 13.2, line = 34, fontSize = 22, scramble = '#ff9e7a',
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: 'relative', height: rows.length * line, fontFamily: "'JetBrains Mono', monospace", fontSize, fontVariantLigatures: 'none' }}>
      {rows.flatMap((row, r) =>
        [...row].map((ch, c) => {
          const at = ch === ' ' ? null : schedule(r, c);
          if (at === null || frame < at) return null;
          const age = frame - at;
          const block = BLOCKS[ch];
          if (block) {
            // 0.6 px of bleed so anti-aliased edges of neighbouring cells overlap instead of leaving a seam.
            return block.map(([x, y, w, h], i) => (
              <div key={`${r}-${c}-${i}`} style={{ position: 'absolute', left: (c + x) * cell - 0.3, top: (r + y) * line - 0.3, width: w * cell + 0.6, height: h * line + 0.6, background: '#e7e9ee' }} />
            ));
          }
          const scrambling = scramble !== null && age < 3;
          const shown = scrambling ? GLYPHS[Math.floor(random(`${r}-${c}-${age}`) * GLYPHS.length)] : ch;
          return (
            <span
              key={`${r}-${c}`}
              style={{
                position: 'absolute', left: c * cell, top: r * line, width: cell, lineHeight: `${line}px`, textAlign: 'center',
                color: scrambling ? (scramble ?? undefined) : '#e7e9ee',
                opacity: scramble === null ? Math.min(1, (age + 1) / 4) : 1,
                textShadow: scrambling ? '0 0 12px rgba(255,140,100,0.9)' : undefined,
              }}
            >
              {shown}
            </span>
          );
        }),
      )}
    </div>
  );
};
```

A schedule from the proven film (`at(s) = Math.round(s * fps)`): logo rows 1-3, cols < 10 at
`at(0.6) + (r - 1) * 3 + col * 1.5`; row 2 text at `at(1.0) + (col - 10) * 1.6`; rules at `at(2.0) + col * 0.6`;
the footer at `at(2.9) + col * 0.9`.

**Why rects.** Box-drawing and block characters rendered as font glyphs on a fractional grid (13.2 px cells, then
scaled 3× on a plane) leave hairline seams between cells. Terminals draw them as shapes; so should the film.

**Variations.** Real ANSI colours per cell (parse the capture's SGR codes), `dim` cells at 0.55 opacity, a typed
command whose placeholder hides from the first keystroke.

**Sound.** One key click per typed character, from the same frame array as the picture, each a random variant
(never the same twice running) with pitch ±5% and level within 3 dB from `random(seed)`. The cell reveal is the
screen drawing, not a person typing: keep it silent.

**Pairs with.** [tilted-plane](tilted-plane.md), [depth-of-field](depth-of-field.md),
[window-chrome](window-chrome.md), [terminal-title](terminal-title.md).

**Seen in.** Not among the studied films; the closest are the monospace agent voice in
[GitHub Copilot agent for Linear @ 0:03-0:09](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=3s) and the terminal
pop-over in [Deeplink to AI coding tools @ 0:03-0:08](https://www.youtube.com/watch?v=Cz52m0vRggk&t=3s).