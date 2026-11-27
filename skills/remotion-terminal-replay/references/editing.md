# Editing a take

A take is real time. The edit decides which stretches play and how fast, without changing a single cell of what was
on screen. `assets/edl.ts` holds it; the composition asks it one question per frame: *which source time is on
screen now?*

- [Segments](#segments): the fields
- [Anchors](#anchors): where a segment starts and ends
- [Cut in on action](#cut-in-on-action): opening a shot on motion
- [Cutting model time honestly](#cutting-model-time-honestly)
- [Trimming dead time](#trimming-dead-time): and keeping the camera on output time
- [The composition](#the-composition): a full replay component, camera and sound
- [Checking](#checking): warnings, stills, edge pairs, logs, level and length

## Segments

```ts
import type { Edit } from './replay';

export const edit: Edit = { segments: [
  { id: 'ask',    from: 'ready-0.6s', to: 'sent' },                              // real time; 0.6 s early is an example
  { id: 'think',  from: 'sent',  to: { after: 'sent', session: 'main', text: '⏺' }, fit: 1.5, model: true },
  { id: 'answer', from: { after: 'sent', session: 'main', text: '⏺' }, to: 'answered+1s' },
  { id: 'look',   from: 'answered+1s', hold: 1.2 },                              // a payoff the viewer must read
] };
```

| Field | Meaning |
|---|---|
| `from`, `to` | Anchors (below). `[from, to)` in source time; anything between segments is cut |
| `speed` | Playback rate (1 = real time) |
| `fit` | Squeeze to this many output seconds; never slower than 1×; wins over `speed` |
| `hold` | Freeze on `from` for this many output seconds (no `to`) |
| `model` | Waiting time: a model thinking, a build, a network call. `SpeedBadge` shows over it; `keystrokes()` plays no keys in it |
| `caption` | Defaults to the caption of the latest marker at `from` |

Extra fields (a shot, a focus pane) ride along: `resolveEdit<S>` keeps your segment type. Keep the camera per
shot, on output time, not per segment (see [Trimming dead time](#trimming-dead-time)).

## Anchors

| Anchor | Resolves to |
|---|---|
| `'sent'` | The first marker with that beat |
| `'start'`, `'end'` | Reserved: the take's first moment (0) and its last; `take.mark()` refuses them as beats |
| `'sent+2.5s'`, `'sent-300ms'` | Offset from it (the unit is required) |
| `{ t: 12000 }` | An absolute source time, ms |
| `{ after: 'sent', session: 'main', text: 'Done' }` | The first frame at or after `sent` where `Done` (or any of an array) shows *more often* than on the frame before: robust to how long the program took, and to the text already being on screen |
| `{ any: [a, b] }` | The first that the take has: a text anchor, with a marker as the fallback |

The full grammar is in [api.md](api.md#anchors). A segment whose anchor is missing is skipped with an `[edl]` warning in the console and in `resolved.warnings`.
Check `warnings` is empty before a final render.

To key a camera or a card to a beat, ask for the anchor's output frame:

```ts
const f = anchorFrame(take, ed, 'approved', fps, warnings);   // null when the take lacks it or the edit cut it
```

It warns (`[edl] anchor approved at 88.79 s falls in cut time`) and returns null rather than a frame. Never turn
that null into 0 or the shot's start: a key on a trimmed beat would jump there without a word. Move the segment
edge, or key the move to another beat.

## Cut in on action

The outcome to aim for: the screen is visibly changing on the first frame of every shot. A marker sits right after
the wait that proved it, which is when the screen has just settled, so a shot that opens on the marker shows a
still terminal for its first frames, and with the camera also starting from rest the film reads as paused.

Open the shot a little *before* its beat, in the last of the motion: the final paint, the cursor arriving, the
previous output finishing. How far back depends on the take. For example (the number is an example, not a
constant; an offset needs its unit, `s` or `ms`):

```ts
{ id: 'ask', from: 'ready-0.6s', to: 'sent' }      // or 'ready-600ms'; not from: 'ready'
```

Then render a still of the shot's first frame and one of the frame before the beat, and compare them. Something on
screen must differ; if not, back off further. If the screen was idle for a long time before the beat, open on the
first key of the next action instead (`{ after: 'ready', session: 'main', text: '/' }` minus a few frames). Don't
hold the stillness.

Only the opening edge of a shot moves earlier. Internal cuts stay on still frames (below), where nothing jumps.

## Cutting model time honestly

A real session has long waits. Three honest ways to shorten them, in order of preference:

1. **Cut** between two segments, with the cut on a still frame (just after a `waitPaint`), so nothing jumps.
2. **Speed it** (`speed: 8`, or `fit: 1.5`) with `model: true`. The `SpeedBadge` shows the rate and a clock hand
   turning at source speed, so the viewer knows time was compressed.
3. **Hold** a finished screen (`hold`) only for a payoff the viewer must read; most strings can pass.

Never alter what the program said: no retyped output, no reordered lines, no edited numbers. If a take says the
wrong thing, record another take. Typing plays at 1× by default (the rhythm is the point). When a typed stretch
must take less time, don't record it faster than the `fast` preset (m 88 ms, ≈8.7 chars/s; past ≈10 chars/s it
reads as a macro and the clicks turn into a buzz). Either cut the middle of the line (a cut, not a speed-up: best
while the line is out of frame or under a move; its keys can keep sounding), or speed the whole stretch up
uniformly and say so: a segment with `speed` (e.g. 1.5) and `<SpeedBadge anySpeed>`, which keeps the human ratios
between keys. `keystrokes()` keeps the keys of a segment up to `maxRate` (2×), so a mild speed-up still clicks.

## Trimming dead time

After the first full cut, trim it. Every wait that is not a payoff is dead time:

- idle before the first key;
- the pause before a paste;
- the wait after Enter;
- the gap before a card draws, and a walk through a menu;
- the moment after a beat lands, and holds.

Cut each to a few frames, on a still frame. A real 49 s cut of a two-person Claude Code teaser ended at 36.5 s this
way, with nothing lost. Don't add holds to make text readable; let the next shot carry on. Hold only a payoff.

**The camera runs on output time.** Give each shot one camera path keyed to output seconds (not to segments or
source time), so a trim inside a shot never jumps or restarts the camera. A segment field says which shot or pane a
stretch belongs to; it is not that stretch's own camera. Group consecutive segments into shots and pass every view
function seconds into the shot:

```ts
type Seg = Segment & { shot: string };
function shots(ed: ResolvedEdit<Seg>) {
  const out: { shot: string; start: number; end: number }[] = [];
  for (const s of ed.segments) {
    const last = out.at(-1);
    if (last && last.shot === s.shot) last.end = s.outStart + s.outFrames;
    else out.push({ shot: s.shot, start: s.outStart, end: s.outStart + s.outFrames });
  }
  return out;
}
```

A trim shortens a shot, so a path spread over the shot's length gets faster, and one on fixed seconds ends sooner.
Pick one on purpose and look at the speed after each trim. Key a move to a beat with `anchorFrame()` (above), never
to a guessed frame.

## The composition

```tsx
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { useTake, frameAt, resolveEdit, sourceTime, keystrokes, TerminalScreen, fitGrid, SpeedBadge, loadFonts, MONO } from './replay';
import { KeyClicks } from './sound/KeyClicks';      // optional: from the keyboard-sounds skill

export const Replay: React.FC = () => {
  const take = useTake('takes/hello/capture.jsonl.gz', { fonts: loadFonts });   // a stable function
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  if (!take) return null;
  const ed = resolveEdit(take, edit, fps);          // memoise with useMemo in a long composition
  const t = sourceTime(ed, frame, fps);
  const shot = frameAt(take, 'main', t);
  const size = take.meta.sessions.main;
  const { strokes } = keystrokes(take, 'main', ed, fps);
  return (
    <AbsoluteFill style={{ background: '#0b0c0d', alignItems: 'center', justifyContent: 'center' }}>
      {shot && <TerminalScreen ansi={shot.ansi} cursor={shot.cursor} size={size} fontFamily={MONO}
                               grid={fitGrid(size.cols, size.rows, width * 0.9, height * 0.9)} />}
      <SpeedBadge edit={ed} frame={frame} sourceMs={t} />
      <KeyClicks strokes={strokes} pack="sfx/keys/topre-purple-hybrid-pbt" />
    </AbsoluteFill>
  );
};
// durationInFrames: resolveEdit(...).frames (use calculateMetadata to set it from the take)
```

- **Camera.** Put the screen inside `WindowChrome` and `TiltedPlane` from **remotion-scene-primitives** for the
  tilted-glass look; `findRow(take, session, segment, 'text')` gives the row to aim a push-in or a focus band at,
  and `followRow(take, session, t, /❯/, { from: seg.srcStart })` a row that eases along as a line scrolls.
- **Sound.** `keystrokes()` maps every logged key through the edit to `KeyStroke`s (`{ frame, code, key }`, with
  `code` a W3C `KeyboardEvent.code`), so **keyboard-sounds**' `KeyClicks strokes={strokes}` plays the real keys on
  the frames they landed: `Enter`, `Backspace`, `ArrowUp` each get their own key, and a paste is one `KeyV`. The
  strokes are plain data, so any other player can take them too. Keys in
  `model` segments or faster than `maxRate` (2×) stay silent; output streaming onto the screen is never typing.
  Keys pressed inside the edit whose moment was cut (between two segments, or under a hold) are listed in
  `dropped` and `warnings` (`[keystrokes] 1 key of main at 88.79 s (Enter) falls in cut time: no sound…`). A key
  the viewer sees pressed, like Enter on an approval, must not be there: move the segment edge. Keys keep sounding
  while the typed line is out of frame; every visible key press clicks.
- **Two panes.** Draw each session with its own `frameAt(take, name, t)`: one clock, so they stay in sync.
- **Several takes.** Pick the best take per beat, but never splice two takes inside one shot.

## Checking

Stills are cheap and full renders are not (a 36 s film with depth of field took 11–16 minutes each). Look at stills
before every full render.

- **Warnings fail the render.** Throw from `calculateMetadata`, so a missing anchor or a lost key can't render
  quietly:
  ```ts
  export const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
    const take = await loadTake(staticFile(TAKE));
    const ed = resolveEdit(take, EDIT, 30);
    const ks = keystrokes(take, '*', ed, 30, { warn: false });
    const all = [...ed.warnings, ...ks.warnings];
    if (all.length) throw new Error(`edit: ${all.join('; ')}`);
    return { durationInFrames: ed.frames };
  };
  ```
- **Stills sheets at named times.** When a note names a time ("at about 31 s"), answer with stills there; across a
  reworked span, every 0.5 s. Render them from one bundle with `@remotion/renderer`'s `renderStill` at `scale: 0.5`
  and tile them with ffmpeg `xstack`. The bundler ignores type errors, so stills can pass while `tsc` fails: run
  both. For one frame: `npx remotion still src/index.ts Replay out/beat.png --frame=N`.
- **Edge pairs across every cut.** Render the frames on both sides of each internal segment edge (`outStart - 1` and
  `outStart`). Within a shot only the screen may change; a camera that jumps is a camera keyed to segments.
- **A per-frame log from a pure frame function.** Put everything a frame shows (shot, segment, camera, focus) in a
  pure `frameView(take, ed, frame, fps, width, height)`, then loop it over every frame in `calculateMetadata` or a
  node script, and summarise each shot as total travel and the spans where focus moves more than 0.25% a frame
  (racks). "The focus moves too much" becomes a number you can lower.
- **Text.** `frameText(take, frame)` is the plain text the screen draws (tabs expanded, rows padded). Compare it
  with what you expect to read on screen. `scripts/at.mjs` prints a pane's numbered rows at a marker or time.
- **Key onsets.** Render with only `KeyClicks` audible and compare `silencedetect` onsets with
  `strokes[i].frame / fps` (keyboard-sounds' `references/mixing.md`). Count strokes with `code: 'Unidentified'`:
  they play the pack's fallback key.
- **Level and length.** Normalise the final mix, then measure it:
  ```bash
  ffmpeg -i out/raw.mp4 -c:v copy -af loudnorm=I=-18:TP=-1.5:LRA=11 -ar 48000 out/film.mp4
  ffmpeg -i out/film.mp4 -af ebur128 -f null - 2>&1 | grep -E '^ +I:'   # about -18 LUFS
  ffprobe -v error -show_entries format=duration -of csv=p=0 out/film.mp4
  ```
