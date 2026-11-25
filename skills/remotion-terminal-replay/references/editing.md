# Editing a take

A take is real time. The edit decides which stretches play and how fast, without changing a single cell of what was
on screen. `assets/edl.ts` holds it; the composition asks it one question per frame: *which source time is on
screen now?*

## Segments

```ts
import type { Edit } from './replay/edl';

export const edit: Edit = { segments: [
  { id: 'ask',    from: 'start', to: 'sent' },                                   // real time
  { id: 'think',  from: 'sent',  to: { after: 'sent', session: 'main', text: '⏺' }, fit: 1.5, model: true },
  { id: 'answer', from: { after: 'sent', session: 'main', text: '⏺' }, to: 'answered+1s' },
  { id: 'look',   from: 'answered+1s', hold: 1.2 },                              // a still to read it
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

Extra fields (a camera, a focus pane) ride along: `resolveEdit<S>` keeps your segment type.

## Anchors

| Anchor | Resolves to |
|---|---|
| `'sent'` | The first marker with that beat; `'start'` and `'end'` are the take's ends |
| `'sent+2.5s'`, `'sent-300ms'` | Offset from it |
| `{ t: 12000 }` | An absolute source time, ms |
| `{ after: 'sent', session: 'main', text: 'Done' }` | The first frame at or after `sent` where `Done` (or any of an array) shows *more often* than on the frame before: robust to how long the program took, and to the text already being on screen |
| `{ any: [a, b] }` | The first that the take has: a text anchor, with a marker as the fallback |

A segment whose anchor is missing is skipped with an `[edl]` warning in the console and in `resolved.warnings`.
Check `warnings` is empty before a final render.

## Cutting model time honestly

A real session has long waits. Three honest ways to shorten them, in order of preference:

1. **Cut** between two segments, with the cut on a still frame (just after a `waitPaint`), so nothing jumps.
2. **Speed it** (`speed: 8`, or `fit: 1.5`) with `model: true`. The `SpeedBadge` shows the rate and a clock hand
   turning at source speed, so the viewer knows time was compressed.
3. **Hold** a finished screen (`hold`) to give the viewer time to read it.

Never alter what the program said: no retyped output, no reordered lines, no edited numbers. If a take says the
wrong thing, record another take. Speeding typing up is not honest either: keep typing at 1× (the rhythm is the
point) and compress only waiting.

## The composition

```tsx
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { useTake } from './replay/useTake';
import { frameAt } from './replay/capture';
import { resolveEdit, sourceTime } from './replay/edl';
import { TerminalScreen, fitGrid } from './replay/TerminalScreen';
import { SpeedBadge } from './replay/SpeedBadge';
import { keystrokes } from './replay/keystrokes';
import { KeyClicks } from './KeyClicks';            // from remotion-keyboard-sounds
import { loadFonts, MONO } from './fonts';          // yours: JetBrains Mono + Noto Symbols, via @remotion/fonts

export const Replay: React.FC = () => {
  const take = useTake('takes/hello/capture.jsonl.gz', { fonts: loadFonts });   // a stable function
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  if (!take) return null;
  const ed = resolveEdit(take, edit, fps);          // memoise with useMemo in a long composition
  const t = sourceTime(ed, frame, fps);
  const shot = frameAt(take, 'main', t);
  const size = take.meta.sessions.main;
  const { at, text } = keystrokes(take, 'main', ed, fps);
  return (
    <AbsoluteFill style={{ background: '#0b0c0d', alignItems: 'center', justifyContent: 'center' }}>
      {shot && <TerminalScreen ansi={shot.ansi} cursor={shot.cursor} size={size} fontFamily={MONO}
                               grid={fitGrid(size.cols, size.rows, width * 0.9, height * 0.9)} />}
      <SpeedBadge edit={ed} frame={frame} sourceMs={t} />
      <KeyClicks at={at} text={text} pack="sfx/keys/topre-purple-hybrid-pbt" />
    </AbsoluteFill>
  );
};
// durationInFrames: resolveEdit(...).frames (use calculateMetadata to set it from the take)
```

- **Camera.** Put the screen inside `WindowChrome` and `TiltedPlane` from **remotion-scene-primitives** for the
  tilted-glass look; `findRow(take, session, segment, 'text')` gives the row to aim a push-in or a focus band at.
- **Sound.** `keystrokes()` maps every logged key through the edit, so **remotion-keyboard-sounds**' `KeyClicks`
  plays the real keystrokes on the frames they landed: Enter is `'\n'`, Backspace `'\b'`, a paste one `v`. Keys in
  `model` segments or faster than `maxRate` (2×) stay silent; output streaming onto the screen is never typing.
- **Two panes.** Draw each session with its own `frameAt(take, name, t)`: one clock, so they stay in sync.
- **Several takes.** Pick the best take per beat, but never splice two takes inside one shot.

## Checking

- Stills at every beat: `npx remotion still src/index.ts Replay out/beat.png --frame=N`.
- A frame's replayed text equals the capture: `frameText(take, frame)` is the plain text the screen draws (tabs
  expanded, rows padded). Compare it with what you expect to read on screen.
- Key onsets: render with only `KeyClicks` audible and compare `silencedetect` onsets with `at[i] / fps`
  (remotion-keyboard-sounds' `references/mixing.md`).
