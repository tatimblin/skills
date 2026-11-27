---
name: remotion-scene-primitives
description: Scene primitives for product teaser, launch and demo videos of any app, website or CLI in Remotion - forty directed shots as customizable components (tilted UI planes with depth of field, browser, desktop and phone frames, streamed results, typed inputs, self-drawing diagrams, title and end cards) that cut in already in motion and pass a motion audit, each with a visual guide, plus a house style from 26 software launch films and 15-45 s beat sheets in 16:9 or 9:16. Use when making a product teaser, launch film, feature announcement or social short in Remotion, when asked to make a video "look like a launch film", when choosing shots, pacing, type and end cards, or when studying how a reference film is cut.
---

# Remotion scene primitives

A kit for cutting a launch film for any software product in Remotion (a web app, a website, a desktop or mobile
app, a CLI): forty named shots, each a component you customize and a short reference with a visual guide, and the
rules that make them add up to a film. The patterns were observed in 26 of Linear's public launch films (March 2025
to October 2026, at one frame per second) and tested in built shorts; each primitive links to the moments it was
seen in. They are craft, not a look to copy: use them with your own product, copy and marks; never copy another
company's logo, wordmark, assets or lines.

## Cut into motion

The commonest failure: a shot whose first frame is a still picture. The windows sit parked, rows wait, the text
field is empty, and everything starts moving on frame 0 together with (or after) the camera. A cut should land on
a scene that is already in motion.

**Rule.** Frame 0 of a shot is a moment *inside* the action: the camera, every object and the content are all in
progress. Only the beat's subject (the one thing the viewer must see begin) may start on screen.

```tsx
const s = frame / fps;                       // wrong: the shot's clock starts at the cut, so everything starts at rest
const p = interpolate(frame, [0, 20], [0, 1], { ...clamp, easing: EASE.out });
const t = useShotTime();                     // right: frame / fps + lead, frame 0 is 1 s into the action
const p = approach(t, 0, 0.5);               // already 86% in and still moving at the cut
```

Every shot in `assets/shots/` and every moving kit component (`TiltedPlane`, `StreamIn`, `TypeOn`,
`SelfDrawingPath`, `Cursor`) runs on this shot clock: `shotTime(frame, fps, lead = 1)` in `assets/path.ts`,
`useShotTime(lead?, clock?)` in `assets/useShotTime.ts`. Author every time in a shot (keys, starts, staggers) on
it. Pass `lead={0}` only to the beat's subject; pass `clock` (output seconds) to run a shot across trims. Then
check it: `motionReport()` in `assets/audit.ts` fails any shot that starts from rest (below).

## Resolving the kit path

Resolve the skill directory once and copy the kit into the video project (it needs only `remotion` and `react`;
`AmbientBed` also needs `@remotion/media`):

```bash
SKILL_DIR=/absolute/path/to/remotion-scene-primitives   # the directory containing this SKILL.md
cp -R "$SKILL_DIR"/assets src/kit                        # the kit, its shots and the audit, imports intact
```

Installed as a Claude Code plugin, that path is `"$CLAUDE_PLUGIN_ROOT"`. What is in it:

- **Shots** (`assets/shots/<slug>.tsx`, one per primitive): `TiltedShot`, `OrbitShot`, `StreamList`, `ArcIn`,
  `PaperStack`, `PhoneMacro`, `EndSequence`... each beside a pure `<slug>.view.ts`.
- **Pure core** (no Remotion; node can test it): `path.ts` (the shot clock, `spline`, `glide`, `glidePt`, `steady`,
  `approach`, `springAt`, `bezier`, `poseAt`, `project`, `bandAlong`), `tokens.ts` (palette, fonts, easings, type
  sizes), `keys.ts` (`keyFrames`, `codeFor`, and `keyStrokes()`: the schedule `TypeOn` draws as `{ frame, code }` strokes for
  the `keyboard-sounds` skill's `<KeyClicks strokes>`), `audit.ts` (`motionReport`, `formatReport`).
- **Components**: `TiltedPlane`, `DepthOfField`, `StreamIn`, `TypeOn`, `SelfDrawingPath` and `Comet`, `Cursor`
  (with `pressAt`, `cursorAt`), `EndCard` (`Line`, `Lockup`), the frames `BrowserChrome`, `WindowChrome` and
  `PhoneFrame` (each a slab with a visible edge, `Slab.tsx`), `BlockGlyph` (block and box characters as rects),
  `AmbientBed` (a looped recorded bed with fades).

## Shots are components

Each shot is customizable in layers, from least to most invasive; every primitive file has a *Customize* section:

1. **Props with good defaults**: pose keys, `lead`, durations, a focus target, `depth`.
2. **Content slots**: `children`, or named slots (`front`/`back`, `screen`, `hero`, `rows`), so any UI fits,
   including another skill's component (a terminal screen) without this kit importing it.
3. **Motion only**: `view(t, props) → { pose?, focus?, layers: { id, x, y, z?, rx?, ry?, rz?, opacity? }[] }` from
   `<slug>.view.ts` is pure: reuse the motion with your own rendering, or audit it.
4. **Copy and edit**: each file's header names the invariants to keep.

## Visual guides

Every primitive file opens with a thumbnail strip: three frames (start, middle, end) of the shot itself, played
on a schematic placeholder interface, never a real product. Read the strip before the prose. Colours are roles:
**blue** `#1f5cff` the subject, the thing in focus; **red** `#ff2a2a` what moves or changes (the new row, the typed
text, the cursor; red wins when the subject is the mover); **yellow** `#ffd400` text placeholders; greys
`#1c1c1e` `#2d2d2f` `#6b6b70` chrome and containers on the films' black. The guides are reproducible: `guides/`
holds a Remotion source (`GuideRoot.tsx`, one composition per primitive, rendering `assets/shots` on
`Placeholder.tsx` blocks) and `guides/render.mjs`, which renders them in a scratch project (never inside the
skill) into `references/primitives/img/<slug>.webp`; its header has the steps. Add a guide with every new shot.

## Workflow

1. **Shape.** Pick a length (15, 30 or 45 s) and the masters (16:9, 9:16, or both; a 9:16 film is composed for
   the tall frame, see below).
2. **Surface.** Where does the product live? A browser (`BrowserChrome`), a desktop window (`WindowChrome`), a
   phone (`PhoneFrame`, [phone-macro](references/primitives/phone-macro.md)), a terminal (`WindowChrome` +
   [terminal-reveal](references/primitives/terminal-reveal.md)), or no frame at all once the viewer knows.
3. **Depth language.** One per film: *tilted* (planes in 3D, depth of field: the 2026 default for UI), *flat*
   (face-on, push/pull and dimming: chat-on-black, third-party apps, websites), or *abstract* (white hairline
   diagrams, mono caps: features with no screen worth showing). Don't mix two in one scene.
4. **Beat sheet.** Fill a template below with real product moments. One payoff per beat; the rest of the beat
   just happens.
5. **Primitives.** Map each beat to a primitive from the index; read its file for parameters, usage and how to
   customize it.
6. **Build.** Shots in `<Series>`/`<Sequence>`, each on the shot clock; fonts bundled and loaded before the first
   frame (see [references/style.md](references/style.md)); everything driven by the frame, nothing by state.
7. **Check.** Render stills at the start, middle and end of every beat (`npx remotion still … --frame=N`), and
   every 0.5 s across any span you reworked; frame 0 of each shot must already show motion. Watch the full film at
   speed before polishing any one shot. Then run [Review your own cut](#review-your-own-cut) and fix what fails.

## House style (weighted to 2026)

- **Black.** Pure `#000` for cards and abstract scenes, near-black `#0b0c0d` behind UI. No gradient backdrops, no
  tinted grounds. Colour comes only from the product's UI: status icons, the primary button, mention tokens.
- **Small type.** One grotesk, medium weight, sentence case, 4-6% of frame height for titles; monospace caps with
  wide tracking for system and agent voices. Never bold display type except one kinetic moment per film.
- **Let things exist.** A teaser glimpses; it doesn't explain. Most of the film is the product simply happening:
  rows arriving, a window passing, a line half out of frame. Only a beat's payoff must read, and even a payoff can
  end up a glimpse. Emphasis is a budget: one or two racks in a 30 s film, at most one macro, at most one whip.
  Never add a cut, a hold or a reframe only to make a string readable.
- **One move per shot, on its own clock.** Each shot opens already moving and holds one continuous move (a drift,
  an [orbit](references/primitives/camera-orbit.md), a pull-back) that never stops, starts, reverses or redirects
  in view to land on a beat. Beats happen inside the frame while the camera keeps going. Every object makes one
  move too: a window that slides in, then pans, then reframes has made three. Cut when the story moves on, not
  every 2-4 s; a long shot with only a slight drift is fine when the action carries it. Break this rarely, on
  purpose. In code: the shot clock, linear moves or `glide()` through keys (`assets/path.ts`), never an ease from
  rest at a shot's start ([Cut into motion](#cut-into-motion)).
- **Panels are slabs, not paper.** A window, card or phone in 3D shows a thin edge, a bright bevel line and a muted
  body (`depth: 'sm' | 'md' | 'lg'` on the kit's frames, 8 px by default; `assets/Slab.tsx` for any card).
- **Rhythm.** Variety comes from the action and from the next shot, not from a wide → close → macro plan inside
  one. Repetition proves things (three near-identical replies say "it keeps working").
- **No captions, no voice-over.** All copy is on screen and short. Music-led or near silent.
- **End.** Either the name resolving over the last shot as it fades (teasers, shorts: the windows keep their own
  trajectories, nothing lifts or settles), or fade to black and separate cards (launch films): feature →
  availability → lockup. 3-4 s of a short, 7-10 s of a 30 s launch.
- **Evolution.** 2025 was flat and face-on: scale push/pull, crops, dim-the-rest, cursor walkthroughs, 43-67 s.
  Late 2025 brought tilt-shift planes and focus bands. 2026 is tilted 3D planes with real depth of field, white
  hairline diagrams in mono caps for abstract features, 17-40 s films, and (newest) plainer chat-on-black with
  zero chrome. Details in [references/style.md](references/style.md).

## Primitive index

| Category | Primitive | One line | File |
|---|---|---|---|
| Camera & planes | Tilted plane drift | UI as a sheet in 3D, camera drifting across it | [tilted-plane](references/primitives/tilted-plane.md) |
| | Depth of field | Sharp band along the plane's rows, the rest blurred; racks only for payoffs | [depth-of-field](references/primitives/depth-of-field.md) |
| | Camera orbit | The camera circles a window in 3D, yaw sweeping one way | [camera-orbit](references/primitives/camera-orbit.md) |
| | Push / pull | Face-on 2D camera: push to the detail, pull back to orient | [push-pull](references/primitives/push-pull.md) |
| | Macro detail | One control or one line at 3-4× as the hero | [macro-detail](references/primitives/macro-detail.md) |
| | Depth stack | Variants fanned diagonally in z | [depth-stack](references/primitives/depth-stack.md) |
| | Card cascade | Cards tumble up through space, layers converging | [card-cascade](references/primitives/card-cascade.md) |
| | Arc in | A window swings in on one arc about a pivot and keeps creeping | [arc-in](references/primitives/arc-in.md) |
| | Paper stack | Same-size sheets overlapping like paper, each on its own path | [paper-stack](references/primitives/paper-stack.md) |
| Reveals & streams | Stream-in | Rows arrive blurred and low, settle sharp | [stream-in](references/primitives/stream-in.md) |
| | Chat on black | Bare chat, replies blur in as ghosts, stack eases up | [chat-stream](references/primitives/chat-stream.md) |
| | Focus follow | The newest row is always the sharp one | [focus-follow](references/primitives/focus-follow.md) |
| | Dim the rest | Old content drops to a quarter, new arrives bright | [dim-the-rest](references/primitives/dim-the-rest.md) |
| | Highlight sweep | Bars wipe in behind phrases, diff lines, selections | [highlight-sweep](references/primitives/highlight-sweep.md) |
| | Terminal reveal | A text screen (CLI) draws cell by cell; blocks drawn as rects | [terminal-reveal](references/primitives/terminal-reveal.md) |
| | List scroll | Names with tinted chips scroll through edge fades | [list-scroll](references/primitives/list-scroll.md) |
| Input & interaction | Prompt type and send | Composer types, tokens chip, send lights, posts | [prompt-type-send](references/primitives/prompt-type-send.md) |
| | Agent status | Dot spinner, swapping status, honest timer | [agent-status](references/primitives/agent-status.md) |
| | Cursor click | Arrow glides, clicks with a dip, state changes | [cursor-click](references/primitives/cursor-click.md) |
| | Menu pop | Menu blurs in, highlight walks, pick, close | [menu-pop](references/primitives/menu-pop.md) |
| Diagrams & abstract | Orbit ring | Tilted ring, labelled steps, a comet runs the loop | [orbit-ring](references/primitives/orbit-ring.md) |
| | Dial carousel | Horizon dial with a bead; the readout swaps | [dial-carousel](references/primitives/dial-carousel.md) |
| | Converging strands | Many curves merge into one release line | [converging-strands](references/primitives/converging-strands.md) |
| | Self-drawing paths | Trees, flows and outlines draw themselves | [self-drawing-path](references/primitives/self-drawing-path.md) |
| | Node graph | Typed pills and connectors on a drifting plane | [node-graph](references/primitives/node-graph.md) |
| | Depth dolly | Camera flies through layered fragments | [depth-dolly](references/primitives/depth-dolly.md) |
| Text & titles | Title card | One centred line resolving out of blur | [title-card](references/primitives/title-card.md) |
| | Terminal title | Mono caps typed with a block cursor | [terminal-title](references/primitives/terminal-title.md) |
| | Rolling word | Fixed prefix, the last word cycles | [rolling-word](references/primitives/rolling-word.md) |
| | Word reveal | Words brighten or rise one by one | [word-reveal](references/primitives/word-reveal.md) |
| Transitions | Travel through | The camera keeps moving past one window to the next | [travel-through](references/primitives/travel-through.md) |
| | Blur through | Blur out / blur in, and the cut vocabulary | [blur-through](references/primitives/blur-through.md) |
| | Whip | Fast blurred re-angle or lateral pan | [whip](references/primitives/whip.md) |
| | Lift to tagline | The hero tilts back and lifts away under a tagline | [lift-to-tagline](references/primitives/lift-to-tagline.md) |
| End cards | End card sequence | Feature → availability → lockup, and variants | [end-card](references/primitives/end-card.md) |
| | Partner lockup | Partner × you; app tiles with chevrons | [partner-lockup](references/primitives/partner-lockup.md) |
| Devices & integrations | Window chrome | Browser, desktop and phone frames from real point sizes, as slabs | [window-chrome](references/primitives/window-chrome.md) |
| | Phone macro | Tilted macro over a phone screen; glass pops | [phone-macro](references/primitives/phone-macro.md) |
| | Two-app split | Light partner half, dark half, synced fields | [two-app-split](references/primitives/two-app-split.md) |
| Sound | Ambient bed | A low, steady recorded drone under the whole film, with fades (`AmbientBed`); `scripts/fetch-ambient.mjs` finds one | [ambient-bed](references/primitives/ambient-bed.md) |

## Compose a film

Each line is a beat: seconds, what happens, the primitive. Swap in your product's real moments; keep the shape.
Beats are what happens in the frame; camera moves run on their own timing across them (a move doesn't start or
stop on a beat). These sheets are launch-film cuts, a payoff per beat; for a teaser, let half the beats be
glimpses.

**15 s (a short, one feature)**
- 0-1 fade up on a tilted plane already moving · [tilted-plane](references/primitives/tilted-plane.md) + [depth-of-field](references/primitives/depth-of-field.md)
- 1-5 the input: a prompt, a search, a form, a command · [prompt-type-send](references/primitives/prompt-type-send.md) / [cursor-click](references/primitives/cursor-click.md)
- 5-10.5 the result streams in; the band holds while it streams, then one rack to the line that matters · [stream-in](references/primitives/stream-in.md) / [depth-of-field](references/primitives/depth-of-field.md)
- 10.5-15 name → lockup, or for a teaser the name over the last shot as it fades · [end-card](references/primitives/end-card.md)

**30 s (the standard launch)**
- 0-2 fade up mid-motion on the surface where the feature lives (page, window, phone) · tilted plane, or sidebar arrival (macro-detail)
- 2-8 the ask: a request types, or one click (the longest beat) · prompt-type-send / [cursor-click](references/primitives/cursor-click.md)
- 8-12 the work, shown honestly: status or progress line, then the first result · [agent-status](references/primitives/agent-status.md) → stream-in
- 12-17 one continuous move across the result; at most one macro in the film · tilted-plane, [travel-through](references/primitives/travel-through.md), macro-detail
- 17-20 proof by repetition, or one pull-back reveal · [chat-stream](references/primitives/chat-stream.md) / [push-pull](references/primitives/push-pull.md)
- 20-21 dim to black, a beat of black · [blur-through](references/primitives/blur-through.md)
- 21-30 feature (1.8 s) → "Now available" (1.8 s) → lockup (4-5 s) · end-card

**45 s (a bigger feature, two chapters)**
- 0-10 abstract establish: the idea as a diagram · [orbit-ring](references/primitives/orbit-ring.md) / [converging-strands](references/primitives/converging-strands.md) / [dial-carousel](references/primitives/dial-carousel.md)
- 10-12 chapter title in mono caps, dissolving into the next shot · [title-card](references/primitives/title-card.md)
- 12-30 the product: ask → work → result as in the 30 s film, cut tighter
- 30-35 breadth: variants in depth or a question swap montage · [depth-stack](references/primitives/depth-stack.md) / prompt-type-send variation
- 35-37 tagline or typed product name · title-card / [terminal-title](references/primitives/terminal-title.md)
- 37-45 availability → lockup · end-card

Full worked films (a web app's 30 s launch with CLI, mobile, website and desktop variants, an abstract 40 s
film, and a 9:16 teaser) are in [references/recipes.md](references/recipes.md).

## Aspect ratios and 9:16

The films are 16:9, with a few cinematic ≈2:1 masters and two 4:3; none are vertical. Compose 16:9 with the
subject in the centre 60% so it survives crops. For 9:16 (1080 × 1920):

- **Compose for the tall frame, don't crop a wide one.** A 9:16 film is its own composition: pick shots for it.
  Tilted planes overflow every edge anyway: keep the plane and re-aim the camera.
- **Narrow, page-like windows.** A 120- or 144-column terminal shrunk to fit looks silly. Crop each window to the
  rows and columns in play ([window-chrome](references/primitives/window-chrome.md), *Crop to the action*) so it
  reads as a page, about 1:1.2 to 1:1.6.
- **Overlap like paper.** "Stacked" means paper on paper, not one above the other. Two windows overlap a lot: the
  front one large, covering most of the back one; stacked windows the same size, differing only by depth
  ([paper-stack](references/primitives/paper-stack.md)). Crop away empty real estate before shrinking anything.
- **Use the height for travel**: the camera moves down or up a window, or past one window to the next
  ([travel-through](references/primitives/travel-through.md)).
- **Stack text with the picture.** The headline goes under or over the plane (upper or lower third), not on it.
- **Size by width.** Titles at 6-8% of frame *width* (≈3.5-4% of height); the end lockup about 35-40% of width.
- **Safe zones.** Keep text out of the top 12%, the bottom 20% and the right 12% (platform UI covers them).
- **Shorter.** 12-20 s; cut the second chapter, keep the ask → result → end card spine.

## Honesty

- **Show the real product.** Real screens and output (or rebuilt from captured text); every on-screen string
  exists in the product. No invented features, counts or integrations.
- **Mark model time.** If an agent took four minutes, show a timer landing on the real total or say "4 min
  later"; never imply instant results. Mark model-written lines `[model]` in scripts: the recording decides them.
- **Credit and marks.** Partner marks only with permission; your own mark on the end card; no imitation of
  another company's brand.

## Study a film yourself

To learn a reference film's cut or extend this kit, read its storyboard (YouTube's scrub-bar thumbnails, about one
frame a second) with `scripts/fetch-storyboard.py`: the steps, the shot-table format and the rules for keeping
someone else's footage local are in [references/study.md](references/study.md).

## Review your own cut

Before showing a cut, run this on it and fix what fails. Checks 1-3, 6 and 7 are computed: write the composition so
everything a frame shows comes from pure functions, one `view(t)` per shot (the shots' own, or your
`frameView(t) → { pose, focus, layers }`), and run `motionReport(view, { frames, fps, lead, beats })` from
`assets/audit.ts` on each (in node, or in `calculateMetadata`). `formatReport()` prints the numbers: "the window
waits for the camera" becomes `FAIL static: object "window" is static while the camera moves`.

Give each layer a `kind`. `object` (the default: a window, card, phone) must keep moving through the shot.
`reveal` (a row, word, chip) arrives and may rest. `stepped` is for content that changes in discrete steps, such as a
recorded terminal screen (a 30 Hz take played at 60 fps), where every new screen would count as one more move.
Encode it as a field that changes on each step, for example `{ id: 'screen', kind: 'stepped', x: indexOfShownFrame }`.
It skips the move, velocity and rest checks. Instead, `hold` fails it when it shows one step for longer than
`maxHold` ms (default 120; set it per layer or in the options). A `stepped` layer counts as content for
`content-paused`. `audit.ts` imports `./path`, so keep it next to `path.ts` (as `cp -R assets src/kit` does).

1. **Shots that start from rest.** `start-at-rest` / `end-at-rest`: the camera's or an object's speed on the first
   or last frame is under 5% of its peak (an ease from rest, an approach with no drift). Fail, unless it is the
   film's last frame. `content-paused` / `static`: no reveal or stepped layer in flight in the first 0.1 s, or an
   object parked while the camera moves: the paused-scene bug. `hold`: a `stepped` layer (a replayed screen) holds
   one step longer than `maxHold` (120 ms by default), so it reads as a freeze.
2. **Direction changes.** `reversal`: a velocity sign change in any camera field or object path. Fail unless the
   script names it as the one exception.
3. **Moves per object per shot.** `moves`: runs of motion separated by stillness. More than one is a fail. Not
   applied to `stepped` layers: their steps are judged by `hold` instead.
4. **Racks.** The report counts focus moves (`focus.racks`, `focus.travel`): more than one per shot, or about
   three per 30 s, needs a payoff named for each.
5. **Emphasis budget.** Count macros, push-ins on a payoff, whips and holds. Name each one's payoff; cut any that
   only make a string readable.
6. **Rigid groups.** `rigid`: two layers whose per-frame deltas are equal on every frame move as one; give each
   its own path.
7. **Timed to the edit.** `camera-on-beat`: pass the beats' times as `beats` and the report fails any change in
   the camera's move (`kinks`, where a key bends it) within two frames of one. Move the key off, or justify it.
8. **Dead time.** List every stretch where nothing new appears for more than about 0.6 s outside a payoff, and
   trim it. Shorter is better: look for cuts every round, unasked.
9. **9:16 composition.** Windows narrow and page-like? Do they overlap? Does the front window cover most of the
   back one? Are stacked windows the same size? Any empty window area that could be cropped?
10. **End.** Does anything lift, settle or turn in the last two seconds? Is there a card the film didn't need?

## Pitfalls

- **Everything is a highlight.** A rack on every row, a push-in on every payoff, a cut per beat and a card per
  idea make a film where nothing stands out. Let most things exist; spend emphasis on one or two moments.
- **Eased from rest.** An ease-in-out from one pose to the next starts every shot at zero speed and settles at
  its end; `interpolate` with one easing over several keys stops at every key; `interpolate(frame, [0, n], ...,
  { ...clamp, easing })` starts every object at rest on the cut. Use the shot clock, linear moves, `glide()`
  through keys and `approach()` plus a drift for arrivals (`assets/path.ts`); keep `EASE.drift` for a film's very
  last move.
- **Seams on fractional grids.** Block and box-drawing characters rendered as glyphs on a 13.2 px cell (or any
  scaled plane) leave hairlines between cells. Draw them as rects with ~0.6 px bleed (`assets/BlockGlyph.tsx`).
- **Depth of field costs.** It renders the scene twice plus a big blur: 2-3× the render time. One band per frame,
  blur under 14 px, no nested bands, and render with `--concurrency` tuned to memory.
- **Fonts must be bundled.** Load local woff2 files with `@remotion/fonts` `loadFont()` behind `delayRender()`;
  a render must never depend on installed fonts. Turn ligatures off for code and terminals.
- **Planes behind the camera.** A plane any part of which comes closer than the `perspective` distance is dropped
  whole by Chrome. Size rotating planes to their content, not the frame.
- **Flattening.** `filter`, `mask`, `opacity < 1` or `overflow: hidden` on a `preserve-3d` element flattens its
  children, and a panel's slab vanishes with them. Keep `preserve-3d` from each panel up to the rotated plane and
  put depth of field and fades on wrappers above the perspective container.
- **Blur rims.** A blurred full-frame layer pulls transparency in at the frame edge; keep the black ground on an
  unfiltered parent.
- **Frame purity.** No CSS transitions or animations, no `Math.random()` (use `random(seed)`), no state that
  differs between the two copies of a depth-of-field scene. `interpolate` input ranges must strictly increase.
- **Scale and sharpness.** Zooming a 1× UI past ~3× softens text; build the UI at 2× and zoom less.
