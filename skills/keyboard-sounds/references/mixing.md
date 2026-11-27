# Mixing and checking key sounds

## Levels

| Layer | Level | Notes |
|---|---|---|
| Key presses | `volume` 0.7–0.9 | The foreground while typing. Space and return play at full `volume`, other keys within `spread` (default 0.2: 80–100%). |
| Key releases | 80% of the press | Built into `planClicks`, so both adapters do it. |
| Ambient bed | 6–10 dB under the keys | Duck it 3 dB while typing if the keys get lost on a phone speaker. |
| Music | Leave it out under typing, or duck it 10 dB | Keys and music fight in the same range. |

Targets for a social video: about −16 to −20 LUFS integrated, true peak below −1 dBTP. A typing-only passage
reads about −28 LUFS on its own; the bed lifts the whole mix into range.

## Rhythm

- `typingFrames(text, start, fps, rhythm)` and `typedStrokes()` (same arguments) run the shared typing model
  (`rhythm.ts`), fitted to the 136M-keystrokes study. `rhythm` is a preset name, a seed string or
  `{ preset, seed, … }`. Gaps are ex-Gaussian around m (the median letter→letter gap; ~9% of them over 2m, none
  under 55 ms), shaped by the keys: alternating hands 0.93×, same finger 1.45×, common bigrams 0.9×, familiar words
  (`the`, `git`, `/room`) 0.82×, rare bigrams and tokens (hashes, unknown flags, unfamiliar paths) 1.4×,
  letter→space 0.92×, a word start 1.28× (1.85× after punctuation), capitals 2.3×, digit and symbol boundaries
  2.2–2.8× while runs inside a class stay quick. Each line drifts in tempo (±12%), composition pauses (median 700 ms)
  fall at clause starts (`thinking: 0` turns them off), the first key waits a lead-in of max(300 ms, 2.5m) and
  Enter waits ~350 ms (~700 ms after a long or consequential line), which sells "sending".
- Presets set m. What the viewer hears is slower than 1000/m:

  | Preset | m | Heard, prose | Heard, shell commands |
  |---|---|---|---|
  | `considered` | 150 ms | ≈4.9 chars/s | ≈4.1 |
  | `fluent` (default) | 105 ms | ≈7.2 chars/s | ≈5.9 |
  | `fast` | 88 ms | ≈8.7 chars/s | ≈7.1 |

  The floor is m 75 ms (≈10 chars/s heard, 120 WPM: the edge of human). `cps` is accepted as a base rate,
  `m = 1000 / (cps × 0.95)` (`cps: 9` is heard at ≈6.5 chars/s). Sustained typing above ≈10 chars/s sounds like a
  macro; 14 chars/s is near world-record pace. A 12–20 chars/s type-on belongs to stylised titles and URL reveals,
  not to anything shown as a person typing.
- Long strings: cut the middle of the line in the edit (an honest cut, keys still sounding while the line is out
  of frame). If a typed beat must be quicker, speed the whole shot up uniformly and show a speed badge (as
  remotion-terminal-replay's `SpeedBadge` does): that keeps the ratios between keys and the 55 ms floor. Never get
  there by raising the rate: the stream turns into a buzz.
- Releases: each stroke's `hold`, else the dwell model (letters ~100 ms, Space ~100, Backspace ~75, Enter ~115,
  × exp(0.25·N), 45–250 ms). Releases often land after the next press, as they do on a real keyboard.
- Timing precision: `KeyClicks` starts clips on whole frames, so at 30 fps the clicks sit on a 33 ms grid (67, 100,
  133 ms gaps), which the ear hears as mechanical (the interval JND is ~6 ms). Render at 60 fps, or mix the keys
  with `mix-keys.mjs` (it places each clip from the strokes' `t`, to the sample) and play that WAV as one
  `<Audio>`. A fractional `<Sequence from>` is accepted by Remotion 4 but doesn't help: `@remotion/media` extracts
  each frame's audio from the media time at that frame, so the part of the clip before the next whole frame (its
  attack) is dropped, not delayed.

## Check a render

```bash
# Loudness and true peak
ffmpeg -hide_banner -i out/video.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:"
# Onsets: the start of each sound after silence; compare with each stroke's time (t, or frame / fps)
ffmpeg -hide_banner -i out/video.mp4 -af silencedetect=noise=-45dB:d=0.02 -f null - 2>&1 | grep silence_end
```

Each `silence_end` near a keystroke should sit within a few milliseconds of its stroke's time (a bed under the keys
hides silence: check onsets on a render with the bed muted).
