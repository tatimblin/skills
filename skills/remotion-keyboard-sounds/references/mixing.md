# Mixing and checking key sounds

## Levels

| Layer | Level | Notes |
|---|---|---|
| Key presses | `volume` 0.7–0.9 | The foreground while typing. Space and return play at full `volume`, letters at 80–100%. |
| Key releases | 80% of the press | Built into `KeyClicks`. |
| Ambient bed | 6–10 dB under the keys | Duck it 3 dB while typing if the keys get lost on a phone speaker. |
| Whoosh or swell on a cut | about the level of the keys | Peak on the cut frame, never under typing. |
| Music | Leave it out under typing, or duck it 10 dB | Keys and music fight in the same range. |

Targets for a social video: about −16 to −20 LUFS integrated, true peak below −1 dBTP. A typing-only passage
reads about −28 LUFS on its own; the bed lifts the whole mix into range.

## Rhythm

- `typingFrames(text, start, fps, { cps })`: 8–12 characters a second reads as fluent; 5–7 as deliberate;
  above 14 sounds like a macro. Keep `jitter` at 0.4–0.6.
- A beat before return (`returnPause`, ~0.35 s) sells "sending".
- Long strings: speed the picture up (show it as model time) rather than packing keys into a buzz.

## Check a render

```bash
# Loudness and true peak
ffmpeg -hide_banner -i out/video.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:"
# Onsets: the start of each sound after silence; compare with at[i] / fps
ffmpeg -hide_banner -i out/video.mp4 -af silencedetect=noise=-45dB:d=0.02 -f null - 2>&1 | grep silence_end
```

Each `silence_end` near a keystroke should sit within a few milliseconds of `at[i] / fps` (a bed under the keys
hides silence: check onsets on a render with the bed muted).
