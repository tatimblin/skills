# Style reference

The numbers below come from 26 launch films published between March 2025 and October 2026, sampled at one frame
per second (so durations are ±0.5 s and angles ±5-10°), weighted toward the 2026 films. `assets/tokens.ts` holds
the same values as code. The house bans (grounds, glows, type, bounce, motion) are one list in SKILL.md, *Banned*;
this file holds the positive numbers.

## Contents

- [Palette](#palette)
- [Type](#type)
- [Motion vocabulary](#motion-vocabulary)
- [Pacing](#pacing)
- [End cards](#end-cards)
- [How the style moved, 2025 → 2026](#how-the-style-moved-2025--2026)

## Palette

| Token | Value | Use |
|---|---|---|
| black | `#000000` | end cards, abstract scenes, everything outside a UI plane |
| ground | `#0b0c0d` | behind face-on UI and bare chat |
| surface | `#141518` (`#111316`-`#1a1c20`) | panels, composers, cards |
| raised | `#1c1d21` | menus, popovers, selected rows |
| hairline | `rgba(255,255,255,.08-.12)` | 1 px borders, inset strokes |
| text | `#f2f2f3` (90-95% white) | primary |
| muted | `#8a8f98` (≈55%) | secondary, prefixes, availability lines |
| faint | `#5c6068` (≈35%) | placeholders, timers |

- **Colour is meaning.** Only the product's own UI carries hue: status (green done, yellow in progress, red bug or
  removed), the primary button, mention tokens, a status dot on a mono label. Abstract scenes are pure greyscale.
  Emphasis comes from brightness, focus and motion.
- **Light is white.** Glows, comet heads, streaks and sheens are white at low alpha (6-13%).
- **Light theme** (2025 only, and partner apps that are light): `#f4f4f4`-`#fafafa` ground, `#1a1a1a` text,
  flat and face-on, soft shadows (`0 8px 24px rgba(0,0,0,.06)`).

## Type

Sizes as a fraction of frame height `H` for 16:9 (H = 1080). For 9:16, use the same fractions of frame **width**.

| Role | Size | Face and setting |
|---|---|---|
| Title / chapter / end-card line | 0.045-0.06 H (48-64 px) | grotesk (Inter-like) 500, sentence case, -0.015em, centred |
| Two-line tagline | 0.04-0.07 H | 400-500, full stop at the end |
| Wordmark in the lockup | ≈0.05 H | 600, -0.02em; lockup 10-15% of frame width |
| Mono caps label / title | 0.02-0.045 H | monospace 400, uppercase, 0.12-0.18em tracking |
| Diagram caption on a plane | ≈0.012 H | mono caps, 0.3em, grey `#666` |
| UI text at macro | native UI, scaled 1.8-3.5× | reads as 22-28 px body |

- **Two voices.** Human and narration in the grotesk; system, agent and diagram labels in mono caps. The agent's
  own replies can be large monospace to separate machine from person.
- **One line of copy** in a frame at a time; no second line competing with it.
- **Bundled fonts.** Ship the woff2 files (Inter and JetBrains Mono are SIL OFL) and load them before render:

```tsx
import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

let loaded: Promise<unknown> | null = null;
export const loadFonts = () =>
  (loaded ||= Promise.all([
    loadFont({ family: 'Inter', url: staticFile('fonts/Inter-var.woff2'), weight: '100 900' }),
    loadFont({ family: 'JetBrains Mono', url: staticFile('fonts/JetBrainsMono-Regular.woff2'), weight: '400' }),
  ]));
// In the composition: const [h] = useState(() => delayRender('fonts'));
//                     useEffect(() => { loadFonts().then(() => continueRender(h)); }, [h]);
```

Subset fonts for glyphs your capture uses that the main face lacks (arrows, icons, box drawing, terminal symbols)
and list them after the main family in the stack.

## Motion vocabulary

| Move | Values | Curve |
|---|---|---|
| Camera drift (inside every shot) | 3-8% of frame per second; push scale 1.00 → 1.08 per shot | linear, or a spline through keys (`glide()`, `assets/path.ts`); never from rest at a shot's start |
| Reveal (rows, cards, titles) | opacity 0 → 1, blur 6-12 → 0 px, rise 6-12 px, 0.3-0.6 s | `bezier(0.16, 1, 0.3, 1)` or spring `{damping: 200}` |
| Pull-back / reveal | 1-2 s, scale 2.5 → 1 or zoom 1.6 → 0.7 | as a shot's one move: linear or `glide()`, already moving at the cut; `bezier(0.65, 0, 0.35, 1)` only when the pull-back is the beat |
| Rack focus | 0.6-1 s between band centres | `bezier(0.65, 0, 0.35, 1)` |
| Whip | 0.3-1 s, blur peaking at 14 px mid-move | `Easing.inOut(Easing.exp)` |
| Pop (mobile glass, status icon) | scale 0.6 → 1.05 → 1 | spring `{damping: 12, stiffness: 180}` |
| Lift away | translateY -60% H, only when the lift is the point | linear: the object's existing speed carried on, never accelerating from rest |
| Arrival (a window sliding or swinging in) | 95% of the way at 3τ, then still creeping | `1 - exp(-(s - s0) / τ)` (`approach()`); never an ease-out that stops dead |
| Typing | a person: ≈6.5-7 effective chars/s (`keyboard-sounds`' `fluent`, the default); ≈4.5-5 composing a prompt (`considered`), ≈8 for a fast typist (`fast`); above about 10 is not human. Caret solid while typing, 1 Hz blink idle | seeded jitter. 12-20 chars/s only for a stylised title or URL type-on, never shown as someone typing. To make typing quicker, cut the middle of the line or speed the whole take up under a speed badge, never raise the rate |
| Stagger | rows 0.12-0.25 s; words 0.12 s; blocks 0.8-1.2 s; events 0.7-1.5 s; replies ≈3 s | |

Overshoot is reserved for physical things popping (glass controls, status icons).

**3D angles.** UI sheet: rotateX 15-35°, rotateY ±10-20°, rotateZ -3 to -20°. Lying flat (a window, a
document): rotateX 50-58°, rotateZ about -30°. Floor or dial: rotateX 60-70°. Perspective 900-2200 px. If you cut between two
views of one window, a mirrored angle reads as a second camera; prefer moving past it to the next subject
([travel-through](primitives/travel-through.md)), or a plain cut.

**Panels are slabs, not paper.** A window, card or phone in 3D has a visible edge, 8 px whatever its size (`'md'`): a
bright bevel line right behind the face, then a muted body darkening from about 20% to 8% grey toward the back.
When a card turns toward the camera, that lit rim is what makes it an object. Built as 1 px slices in
`assets/Slab.tsx`; it needs `preserve-3d` all the way up to the rotated plane (details in
[tilted-plane](primitives/tilted-plane.md)).

## Pacing

- **Length.** 2026 films run 17-40 s (median ≈30); 2025 feature films ran 43-67 s; long documentary films
  intercut live action with UI inserts and are another genre.
- **Beats.** 2-4 s of action each, and one shot can carry several; the typed prompt up to 7 s; text cards 1.5-2 s; the lockup 3-5 s.
- **Cuts.** A shot lasts as long as its action. Cut-free stretches (one take with a focus band, a cascade, a
  stack) are as current as hard cuts. When you cut, cut hard, or travel through space to the next subject
  ([travel-through](primitives/travel-through.md)); a new crop and angle on each cut is the 16:9 house habit, not
  a requirement. Blur or fade only into and out of black.
- **Length.** Shorter is better. After the first full cut, trim every wait that isn't a payoff (idle before keys,
  the wait after Enter, the gap before a card, a hold after a beat lands); a built short lost a quarter of its
  length this way and nothing else.
- **Proportions.** A launch film is about two thirds product, one third end sequence (7-10 s of a 30 s film); a
  short spends 90% on product, ending on the name over the last shot.
- **Sound** (not observable in the storyboards; practice from a built short). A low recorded bed that rises with
  the picture and falls away under the end card ([ambient-bed](primitives/ambient-bed.md)), and a key click per
  character a person types, frame-exact, from the same schedule as the picture (`keyStrokes()` in `assets/keys.ts`
  gives `{ frame, code }` strokes for the `keyboard-sounds` skill's `KeyClicks`). Nothing for things the screen
  draws by itself, and nothing on cuts or cards: no whooshes or tones.

## End cards

**Teasers and shorts: the title over the last shot.** The last shot doesn't stop: every window keeps its own
trajectory and only fades to black and softens (blur 0 → 10 px) while the name resolves out of blur over it. The
tagline goes on its own line, smaller and grey. 3-4 s in all; no mark unless the brand needs one
([end-card](primitives/end-card.md)).

**Launch films: separate cards.** All centred on pure black, each its own card, each resolving out of a 12 px blur
over 0.6-0.8 s:

1. *(optional)* the feature's glyph, then glyph + name
2. the feature name, or a benefit tagline, or `NAME█` typed in mono caps
3. the availability line ("Now available", "Now in preview") in white or grey
4. the company mark + wordmark, held 3-5 s, cut to black on the final frame

Partner films insert "Partner × You" before the lockup, or skip the partner on the card entirely and show them in
the demo. A two-tone tagline (statement white, availability grey on the line below) can replace steps 2-3.

## How the style moved, 2025 → 2026

| Period | Films (examples) | Look |
|---|---|---|
| Early 2025 | Sub-teams, Pulse, Customer requests, For Agents | Flat and face-on. Motion is scale push/pull, crops and vertical drift; dim-the-rest instead of cuts; cursor walkthroughs; word-by-word headlines; some light-theme editorial films. 33-67 s. |
| Mid-late 2025 | Product Intelligence, Cursor, Sentry + Cursor, Copilot, Slack agent, Codex | Tilt-shift arrives: UI on tilted planes with a narrow focus band, the band following a growing feed in one take. Partner lockups. Stylised one-offs (a retro glowing-wireframe CRT). 16-35 s. |
| 2026 | Reviews, Agent, Releases, Code Intelligence, Diffs, Loops, Coding Sessions mobile, Loops updates, Coding environments | Tilted 3D planes at steeper angles with real depth of field as the default container for UI. Features without a screen become white-hairline diagrams with mono-caps labels (orbit rings, dials, converging strands) and a comet or bead as the only light. Mono `NAME█ → AVAILABLE NOW█` end cards. Cut-free sections (card cascades, dial whips). ≈2:1 and 4:3 masters appear. 17-40 s. |
| Oct 2026 | Trigger Loops from GitHub | The plainest yet: a bare chat face-on on near-black, no chrome, no 3D, a 7 s typed prompt, three blur-in replies, then name → "Now available" → lockup. |

Read it as: the container got more cinematic through 2026 while the content got quieter, and the October 2026 film
(the last one observed) shows that a plain, honest chat with good timing is as current as a tilted plane.
