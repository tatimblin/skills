---
name: remotion-scene-primitives
description: A library of scene primitives for product teaser, launch and demo videos of any app, website or UI (web app, desktop app, mobile app, website, CLI) built in Remotion - tilted UI planes with depth of field and slab edges, browser, desktop and phone frames, streamed results, typed inputs, status lines, self-drawing diagrams, title and end cards - each with parameters, a working frame-driven TSX snippet, a primary-colour visual guide of the move and deep links to where it was observed, plus a house style distilled from 26 recent software launch films, beat sheets for 15, 30 and 45 second films in 16:9 or 9:16, and a script to study any film's storyboard yourself. Use when making a product teaser, launch film, feature announcement, changelog video or social short in Remotion, when asked to make a video "look like a launch film", when choosing shots, pacing, type and end cards for a software product video, or when studying how a reference film is cut.
---

# Remotion scene primitives

A kit for cutting a launch film for any software product in Remotion (a web app, a website, a desktop or mobile
app, a CLI): forty named shots, each a short reference with a working component and a visual guide, and the
rules that make them add up to a film. The patterns were observed in 26 of Linear's public launch films (March 2025
to October 2026, at one frame per second) and tested in a built launch short; each primitive links to the moments
it was seen in. They are craft, not a look to copy: use them with your own product, your own copy and your own
marks; never copy another company's logo, wordmark, assets or lines.

## Resolving the kit path

Snippets in `references/primitives/` are self-contained. The polished, reusable versions live in `assets/` beside
this file. Resolve the directory once and copy what you need into the video project's `src/`:

```bash
SKILL_DIR=/absolute/path/to/remotion-scene-primitives   # the directory containing this SKILL.md
cp "$SKILL_DIR"/assets/{tokens.ts,TiltedPlane.tsx,DepthOfField.tsx} src/scenes/
```

Installed as a Claude Code plugin, that path is `"$CLAUDE_PLUGIN_ROOT"`. The kit needs only `remotion` and
`react`: `tokens.ts` (palette, fonts, easings), `path.ts` (camera curves that never start from rest: `spline`,
`glide`, `glidePt`, `steady`, `approach`), `TiltedPlane` (with `project()` and `bandAlong()`; copy `path.ts` and
`Slab.tsx` with it), `DepthOfField`, `StreamIn`, `TypeOn` (with
`keyFrames()` for key-click sync), `SelfDrawingPath` and `Comet`, `EndCard` (`Line`, `Lockup`), the frames
`BrowserChrome`, `WindowChrome` and `PhoneFrame` (each a slab with a visible edge; copy `Slab.tsx` with them, and
`WindowChrome.tsx` with `BrowserChrome`), `BlockGlyph` (block and box characters as rects), `Cursor` (with
`pressAt()`), and `AmbientBed` (a looped recorded bed with fades; it also needs `@remotion/media`).

## Visual guides

Every primitive file opens with a thumbnail strip: three frames (start, middle, end of the move) of the kit's own
motion played on a schematic placeholder interface, never a real product. Read the strip before the prose. The
colours are roles, the same in every guide:

| Colour | Role |
|---|---|
| **blue** `#1f5cff` | the subject: what the shot is about, the thing in focus |
| **red** `#ff2a2a` | what moves or changes in this primitive: the new row, the typed text, the cursor, the swapped word (red wins when the subject itself is the mover) |
| **yellow** `#ffd400` | text placeholders: bars for lines of type; real words only where the primitive is about words |
| greys `#1c1c1e` `#2d2d2f` `#6b6b70` | chrome and containers (windows, rows, slab edges) on the films' black |

The guides are reproducible: `guides/` holds a Remotion source (`GuideRoot.tsx`, one composition per primitive,
built from the `Placeholder.tsx` blocks and the kit's `assets/`) and `guides/render.mjs`, which renders them in a
scratch Remotion project (never inside the skill) and writes `references/primitives/img/<slug>.webp`. Its header
has the steps. Add a guide with every new primitive.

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
5. **Primitives.** Map each beat to a primitive from the index; read its file for parameters and code.
6. **Build.** Scenes as components in `<Series>`/`<Sequence>`; fonts bundled and loaded before the first frame
   (see [references/style.md](references/style.md)); everything driven by `useCurrentFrame()`.
7. **Check.** Render stills at the start, middle and end of every beat (`npx remotion still … --frame=N`), and
   every 0.5 s across any span you reworked; watch the full film at speed before polishing any one shot. Then run
   [Review your own cut](#review-your-own-cut) on it and fix what fails before showing anyone.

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
  purpose. In code: linear moves or `glide()` through keys (`assets/path.ts`), never an ease from rest at a shot's
  start.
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

- **Show the real product.** Capture real screens and real output (or rebuild them from captured text);
  every on-screen string should exist in the product. No invented features, counts or integrations.
- **Mark model time.** If a model or agent took four minutes, the film either shows a timer that lands on the
  real total, or says "4 min later". Never imply instant results. In scripts, mark model-written lines
  `[model]`: the recording decides those words.
- **Credit and marks.** Partner marks only with permission and per their guidelines; your own mark on the end
  card; no imitation of another company's brand.

## Study a film yourself

To learn a reference film's cut (or extend this kit), read its storyboard: YouTube's scrub-bar thumbnails, about
one frame a second.

1. **Find films.** `python3 "$SKILL_DIR"/scripts/fetch-storyboard.py --list --out /tmp/study --after 2026-01-01 URL` prints
   `id | date | title` for a playlist or channel URL (it reads the page's `"videoId":"…"` entries, about the first
   100, and each watch page's `"publishDate"`) without downloading; keep the ones worth studying.
2. **Fetch.** `python3 "$SKILL_DIR"/scripts/fetch-storyboard.py --out /tmp/study ID_OR_URL…` takes ids, watch URLs, youtu.be and
   /shorts/ links, and playlist URLs; prints one line per video and skips ones already in the directory. Each gets
   `/tmp/study/<id>/sheetN.png` and `index.json` (frame size, interval, cols × rows).
3. **Read the sheets.** Each sheet is a `cols × rows` grid, row-major: frame `k` of sheet `n` shows the film at
   `(n × cols × rows + k) × interval_ms`. Frames are about 320 px wide at one per second (slower for long videos),
   so every time is ±0.5 s and every angle ±5-10°.
4. **Write a shot table.** View each sheet with the image-reading tool and note one row per shot:
   `| Time | Size | Camera (angle, move) | On screen | In / out | Type |`, then a few lines of techniques. Map each
   shot onto a primitive here; for a move none covers, draft a new primitive file in the house format (looks like,
   use when, parameters, snippet, variations, pairs with, seen in with deep links) and add its guide.
5. **Fan out.** For a big playlist, give each subagent a few films (fetch, read, write their tables), then merge
   the tables into patterns yourself.
6. **Keep it local.** Storyboards are someone else's footage: keep them in a scratch directory, never commit them,
   never ship them in a skill. Cite moments as links (`[Film @ 0:12](https://www.youtube.com/watch?v=ID&t=12s)`);
   the schematic guides are what a skill ships.

## Review your own cut

Before showing a cut, run this on it and fix what fails:

1. **Shots that start from rest.** For each shot, the camera's and every object's speed on its first and last
   frame: any zero is a fail (unless it is the film's last frame).
2. **Direction changes.** Per shot, count reversals or stops of each camera parameter (x, y, zoom, tilt, turn,
   yaw) and each object's path: more than zero is a fail unless the script names it as the one exception.
3. **Moves per object per shot.** Count distinct moves (a slide, then a pan, then a reframe = 3). More than one
   is a fail.
4. **Racks.** Count focus-band moves in the film: more than one per shot, or about three per 30 s, needs a payoff
   named for each.
5. **Emphasis budget.** Count macros, push-ins on a payoff, whips and holds. Name each one's payoff; cut any that
   only make a string readable.
6. **Rigid groups.** Any two objects whose transforms change by the same amount every frame are moving as one:
   give each its own path.
7. **Timed to the edit.** Does any camera key sit on a beat's timestamp? Move it off, or justify it.
8. **Dead time.** List every stretch where nothing new appears for more than about 0.6 s outside a payoff, and
   trim it. Shorter is better: look for cuts every round, unasked.
9. **9:16 composition.** Windows narrow and page-like? Do they overlap? Does the front window cover most of the
   back one? Are stacked windows the same size? Any empty window area that could be cropped?
10. **End.** Does anything lift, settle or turn in the last two seconds? Is there a card the film didn't need?

Checks 1-4, 6 and 7 can be computed, not judged from stills. Write the composition so everything a frame shows
comes from one pure function, `frameView(frame) → { shot, pose, focus, layers: [{ id, x, y, z, rx, ry, rz }] }`
(the kit's `poseAt()` gives a `TiltedPlane`'s pose), and render from it. Then a small script beside the
composition (or `calculateMetadata`) samples it at every frame and prints, per shot: the speed of each field on
the first and last frame, the sign changes of each field's velocity, the number of frames the focus point moves
and how far, and any two layers whose per-frame deltas are equal. "The focus moves too much" becomes "seven racks,
1900 px of band travel"; fix the numbers before anyone watches.

## Pitfalls

- **Everything is a highlight.** A rack on every row, a push-in on every payoff, a cut per beat and a card per
  idea make a film where nothing stands out. Let most things exist; spend emphasis on one or two moments.
- **Eased from rest.** An ease-in-out from one pose to the next starts every shot at zero speed and settles at
  its end; `interpolate` with one easing over several keys stops at every key. Use linear moves, `glide()` through
  keys and `approach()` for arrivals (`assets/path.ts`); keep `EASE.drift` for a film's very last move.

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
