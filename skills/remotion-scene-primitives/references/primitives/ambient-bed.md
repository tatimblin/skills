# Ambient bed

![Ambient bed: the timeline](img/ambient-bed.webp)

*Guide.* A timeline, since sound has no picture. Blue: the shots; grey: the end cards. Yellow: the bed's level, fading in with the first picture and out under the lockup.

Sound · pairs with: every shot, `end-card`, the `remotion-keyboard-sounds` skill · asset: `assets/AmbientBed.tsx`

**Looks like** (sounds like). A low, steady atmosphere under the whole film: a drone or soft pad with no melody,
no beat and almost no movement. It fades up with the first picture, sits under everything, and fades out under the
end card to silence on the last frame. Key sounds and interface clicks sit on top of it; music, if any, never plays
under typing. Cuts and cards stay silent: no whoosh, swell or tone. Launch films use it to make black feel like a
room instead of silence.

**Use when.** Every film. The bed is the one sound that is always there.

| Parameter | Default | Range and notes |
|---|---|---|
| bed level | about 6-10 dB under the keys | the film reads -16 to -20 LUFS integrated with the keys on top |
| fade in | 1-1.5 s, with the first picture | from silence, never a hard start |
| fade out | the last 1.5-2 s, under the lockup | ends at the last frame |
| movement | loudness range under ~7 LU | a bed that swells pulls focus |
| brightness | spectral centroid ~100-800 Hz | darker reads "premium"; hiss and birds read "nature video" |

**Getting a bed.** `scripts/fetch-ambient.mjs` does the whole loop from the video project's root:

```bash
node "$SKILL_DIR"/scripts/fetch-ambient.mjs --list                  # free packs, sizes, terms
node "$SKILL_DIR"/scripts/fetch-ambient.mjs fetch ambient-15        # 28 MB; the cinematic-* packs are ~1 GB each
node "$SKILL_DIR"/scripts/fetch-ambient.mjs rank --top 8            # steady and dark first (or --dir ANY_FOLDER)
node "$SKILL_DIR"/scripts/fetch-ambient.mjs pick ".ambient-cache/ambient-15/…/Windy Desert.mp3"
# -> public/sfx/ambient/windy-desert.mp3 at -22 LUFS, for <AmbientBed src="sfx/ambient/windy-desert.mp3" />
```

Downloads go to `.ambient-cache/` and picks to `public/sfx/ambient/`: gitignore both in a public repo. Audition the
top few before picking; the numbers narrow the field, your ear decides.

**Choosing by hand.** The same measurements, for any file:

```bash
# loudness and loudness range (LRA): want LRA under ~7
ffmpeg -hide_banner -t 30 -i bed.wav -af ebur128 -f null - 2>&1 | grep -E "^\s+(I|LRA):"
# spectral centroid in Hz (lower = darker)
ffmpeg -hide_banner -t 30 -i bed.wav -af aspectralstats=measure=centroid,ametadata=print:key=lavfi.aspectralstats.1.centroid -f null - 2>&1 \
  | grep centroid= | awk -F= '{s+=$2;n++} END{print s/n}'
```

Sources with a licence that allows use in a published video (download them yourself; check the terms, and never
commit the files to a public repo when the terms forbid redistribution):
- PremiumBeat's free packs: "15 Free Ambient Background Tracks"
  (https://www.premiumbeat.com/blog/free-ambient-background-tracks/; "Windy Desert" is a steady, dark drone) and
  "80+ Free Cinematic Atmospheres" (https://www.premiumbeat.com/blog/80-free-cinematic-atmospheres-sound-files/;
  each pack has `LOOPS/*_LOOP.wav` stems, several of them steady pads and sub drones). Terms: free in any personal
  or commercial project; no reselling or redistributing the files.
- CC0 recordings on freesound.org (search "drone", "room tone", "pad"; filter by the CC0 licence).

```tsx
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { AmbientBed } from './AmbientBed'; // assets/AmbientBed.tsx, copied beside this file

// A 30 s film: the bed rises over the first 1.2 s and falls to silence over the last 1.8 s.
export const Film: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: '#000' }}>
    <AmbientBed src="sfx/ambient/windy-desert.mp3" level={0.8} fadeIn={1.2} fadeOut={1.8} />
    {children}
  </AbsoluteFill>
);
```

`AmbientBed` takes `src` (a loopable file under `public/`), `level` (0-1 once faded in, default 0.8), and `fadeIn`
and `fadeOut` in seconds (1.2 and 1.8); the fade out ends on the composition's last frame. Mount it once at the root
of the composition, beside the shots, not inside a shot's `<Sequence>` (it would restart at every cut). Needs
`npx remotion add @remotion/media`.

**Mixing.** Render, then measure the whole film (`ffmpeg -i out.mp4 -af ebur128=peak=true -f null -`). If it lands
quieter than about -20 LUFS, raise the bed and keys toward 1.0 first; for the last few dB, normalise the finished file
without touching the picture:

```bash
ffmpeg -i out.mp4 -c:v copy -af loudnorm=I=-18:TP=-1.5:LRA=11 -c:a aac -b:a 192k out-final.mp4
```

**Variations.** A bed that changes once, at the act break (a second, slightly brighter loop crossfaded over 1 s); a
room tone instead of a drone for a talking-head cut-in.

**Seen in.** The bed itself can't be observed from storyboards; this follows practice from a built 22 s short (a two-person join, tilted-plane shots, real key sounds) and the films' quiet visual pacing, which leaves room for it.