# Terminal type-on title

![Terminal type-on title: start, middle, end](img/terminal-title.webp)

*Guide.* Yellow: the mono caps. Red: the block cursor typing them.

Text & titles · shot: `assets/shots/terminal-title.tsx` (`TerminalTitle`) · kit: `assets/keys.ts`

**Looks like.** Mono caps typed at the centre of a black frame with a solid block cursor: `R█` → `RELEASES█`.
It holds, clears in one frame to `█`, and types again: `AVAILABLE NOW█`. Then the lockup. A developer-voice
alternative to the sans title card. Variants: a sans title with an underscore cursor, a small availability line
typed under a headline, or the URL typed as the last card of a long film.

**Use when.** Developer tools and technical features (an API, a CLI, an SDK); the product-name and availability
reveal before the lockup. For other products the sans [title card](title-card.md) is the default.

| Parameter | Default | Range and notes |
|---|---|---|
| speed | 11 chars/s | a stylised type-on, not a person typing: 10-12 for titles, 12-20 for a URL. If the shot is meant as someone typing, use human rates instead (≈6.5-7 chars/s, `keyboard-sounds`' `fluent`; above about 10 is not human) |
| cursor | block `0.6em × 1em`, solid while typing, 2 Hz blink idle | |
| hold | 1 s after each line | |
| clear | instant (one frame) | |
| type | mono caps 4.5% of height, 0.12em tracking | |

```tsx
import { TerminalTitle, schedule } from './kit/shots/terminal-title';
import { keyStrokes } from './kit/keys';

const lines = ['FEATURE', 'AVAILABLE NOW'];
<TerminalTitle lines={lines} cps={11} hold={1} start={0.65} /> // a stylised title rate, not human typing
// sound: one stroke list per line, from the same schedule
const strokes = schedule({ lines, start: 0.65, fps }).flatMap((s, i) => keyStrokes(lines[i], s.start, 11, fps, `title-${i}`));
```

**Customize.**
1. *Props:* `lines`, `cps`, `hold`, `start` and `seed` (shot-clock seconds; by default the first line is already
   typing at the cut), `push` (a slow linear push on the type), `lead` (1 s), `size`, `color`, `background`,
   `clock`.
2. *Slots:* the lines are plain strings (each character is a key).
3. *Motion only:* `view(t, props)` in `terminal-title.view.ts` gives the `line`, how many characters are `typed`
   and the layers; `schedule(props)` gives each line's start and key frames.
4. *Copy and edit:* characters come only from `keyFrames()`; the header lists the invariants.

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