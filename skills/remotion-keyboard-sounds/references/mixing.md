# Mixing and checking key sounds

## Levels

| Layer | Level | Notes |
|---|---|---|
| Key presses | `volume` 0.7–0.9 | The foreground while typing. Space and return play at full `volume`, letters at 80–100%. |
| Key releases | 80% of the press | Built into `KeyClicks`. |
| Ambient bed | 6–10 dB under the keys | Duck it 3 dB while typing if the keys get lost on a phone speaker. |
| Music | Leave it out under typing, or duck it 10 dB | Keys and music fight in the same range. |

Targets for a social video: about −16 to −20 LUFS integrated, true peak below −1 dBTP. A typing-only passage
reads about −28 LUFS on its own; the bed lifts the whole mix into range.

## Rhythm

- `typingFrames(text, start, fps, { cps, seed })` runs the shared typing model (`rhythm.ts`): a beat at each
  word boundary (longer after punctuation), bursts at 0.5–0.7× the base gap through common bigrams and familiar
  words (`the`, `and`, `git`, `/room`), a hesitation before shifted keys, digits and symbols, a stumble across
  the hands, rare thinking pauses at clauses (`thinking: 0` turns them off), a slow first key, slowing over the
  last keys of a line and a 300–600 ms pause before return, which sells "sending".
- `cps` (default 10) is the base rate: 8–12 reads as fluent; 5–7 as deliberate; above 14 sounds like a macro. The
  word beats make the real pace a little slower. `jitter` (default 0.35) sets how uneven regular gaps are; the same
  `seed` always gives the same frames. `familiar` lists the words typed in a burst.
- 1.0's `wordPause` and `returnPause` are still accepted but ignored.
- Long strings: cut the middle of the line in the edit (an honest cut, keys still sounding while the line is out
  of frame) rather than packing keys into a buzz. Never speed typing up: the rhythm is what sells it, and
  remotion-terminal-replay's edit keeps typing at 1× for the same reason.

## Check a render

```bash
# Loudness and true peak
ffmpeg -hide_banner -i out/video.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:"
# Onsets: the start of each sound after silence; compare with at[i] / fps
ffmpeg -hide_banner -i out/video.mp4 -af silencedetect=noise=-45dB:d=0.02 -f null - 2>&1 | grep silence_end
```

Each `silence_end` near a keystroke should sit within a few milliseconds of `at[i] / fps` (a bed under the keys
hides silence: check onsets on a render with the bed muted).
