# Terminal reveal (a text screen, cell by cell)

![Terminal reveal: start, middle, end](img/terminal-reveal.webp)

*Guide.* Blue: block-art logo cells; yellow: text cells; red: the cells drawing in right now. Grey: window chrome and a rule.

Reveals & streams · shot: `assets/shots/terminal-reveal.tsx` (`TerminalReveal`) · kit: `assets/BlockGlyph.tsx`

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
| scramble | 0.1 s (3 frames) per cell | `0` for a quieter fade-in over `fade` (0.13 s) |
| typing | 4-5 frames per key, +3 after the first | one key click per character |
| caret | block, blinks every 15 frames | |

```tsx
import { TerminalReveal } from './kit/shots/terminal-reveal';

<TiltedShot width={1700} height={1000} from={a} to={b}>
  <WindowChrome width={1700} height={1000} title="zsh">
    <TerminalReveal
      rows={capture.split('\n')} // text from `tmux capture-pane -ep`, or any screen
      schedule={(r, c) => (r <= 2 && c < 10 ? 0.6 + (r - 1) * 0.1 + c * 0.05 : 1.0 + r * 0.2 + c * 0.03)}
    />
  </WindowChrome>
</TiltedShot>
```

**Customize.**
1. *Props:* `rows`, `schedule` (shot-clock **seconds** each cell appears, or null; it was frames), `scramble`
   (0.1 s; 0 for a fade-in over `fade`), `cell`, `line`, `fontSize`, `color`, `scrambleColor`, `lead` (1 s: the
   screen is already drawing at the cut; `lead={0}` when the empty screen is the beat), `clock`.
   If you pass `lead={0}`, name the one thing the viewer must see begin; everything else in the shot keeps the
   default lead.
2. *Slots:* `renderCell` draws each cell yourself (real ANSI colours, a placeholder bar). A real terminal screen
   from another skill (a recorded session's screen component) needs no import here: put it in the same
   `TiltedShot` or window slot once the reveal is done, or hand its text rows to `rows`.
3. *Motion only:* `view(t, props)` in `terminal-reveal.view.ts` gives every cell as a reveal (`x` its column, `y`
   its row, `opacity`); `cellState(t, at)` its age and scramble.
4. *Copy and edit:* the header lists the invariants (rects for blocks, seeded scramble, schedule on the clock).

A schedule from the proven film (seconds at 30 fps): logo rows 1-3, cols < 10 at
`0.6 + (r - 1) * 0.1 + col * 0.05`; row 2 text at `1.0 + (col - 10) * 0.053`; rules at `2.0 + col * 0.02`;
the footer at `2.9 + col * 0.03`. On the shot clock with the default lead, the logo is filling at the cut.

**Why rects.** Box-drawing and block characters rendered as font glyphs on a fractional grid (13.2 px cells, then
scaled 3× on a plane) leave hairline seams between cells. Terminals draw them as shapes; so should the film.

**Variations.** Real ANSI colours per cell (parse the capture's SGR codes), `dim` cells at 0.55 opacity, a typed
command whose placeholder hides from the first keystroke.

**Sound.** One key click per typed character, from the same schedule as the picture: hand the `keyboard-sounds`
skill's `<KeyClicks strokes={...} pack={...} />` `{ frame, code }` strokes, from `keyStrokes()` in `assets/keys.ts`
(the same arguments as the `TypeOn` that draws the text) or that skill's own `typedStrokes()`. It picks the
variants, pitch and level. The cell reveal is the screen drawing, not a person typing: keep it silent.

**Pairs with.** [tilted-plane](tilted-plane.md), [depth-of-field](depth-of-field.md),
[window-chrome](window-chrome.md), [terminal-title](terminal-title.md).

**Seen in.** Not among the studied films; the closest are the monospace agent voice in
[GitHub Copilot agent for Linear @ 0:03-0:09](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=3s) and the terminal
pop-over in [Deeplink to AI coding tools @ 0:03-0:08](https://www.youtube.com/watch?v=Cz52m0vRggk&t=3s).