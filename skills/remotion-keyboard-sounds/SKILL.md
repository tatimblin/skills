---
name: remotion-keyboard-sounds
description: Adds realistic mechanical keyboard sounds to a Remotion video - real recorded key presses and releases from Mechvibes sound packs, cut into one clip per key and played frame-exact on each typed character, with a human typing rhythm, plus licence checks and mixing levels. Use when a video shows typing (a terminal, a prompt, a code editor, a search box, a chat) and needs key sounds, when key clicks sound fake or repetitive, when asked for "keyboard sounds", "typing sounds", "ASMR keyboard" or "mechanical keyboard audio" in a video, or when syncing key sounds to on-screen text.
---

# Remotion keyboard sounds

Typing in a product video sells the moment, and fake clicks ruin it: one sample on every key, no release, a
machine-gun rhythm. This skill uses real recordings instead. A Mechvibes sound pack holds a whole keyboard
recorded key by key, with each key's press and release; `scripts/cut-pack.mjs` cuts it into clips, and the
`KeyClicks` component plays the right key's press on the exact frame a character appears, then its release
60–100 ms later. `typingFrames()` gives the typing a human rhythm (the seeded model in `assets/rhythm.ts`, shared
with the remotion-terminal-replay skill's recorder), and both the picture and the sound read the same frames, so
they can never drift.

No audio ships with this skill. You fetch a pack into the video project and check its licence (step 2).

## Paths

Resolve this skill's directory once (installed as a Claude Code plugin it is `"$CLAUDE_PLUGIN_ROOT"`):

```bash
SKILL_DIR=/absolute/path/to/remotion-keyboard-sounds   # the directory containing this SKILL.md
```

## Workflow

1. **Install the pieces** into the Remotion project (needs `@remotion/media` for `<Audio>`, node 18+, ffmpeg):
   ```bash
   npx remotion add @remotion/media
   cp "$SKILL_DIR"/assets/{KeyClicks.tsx,typing.ts,rhythm.ts} src/components/
   ```
2. **Choose a pack and check its licence** (read [references/licensing.md](references/licensing.md) first):
   - The packs bundled in the Mechvibes repo are MIT. `node "$SKILL_DIR"/scripts/cut-pack.mjs --list` names them
     (Cherry MX black/blue/brown/red in ABS or PBT, Everglide Oreo and Crystal Purple, a Topre hybrid). A good
     default for a "thocky" product video is `topre-purple-hybrid-pbt`; `eg-oreo` is softer and creamier.
   - The mechvibes.com library has hundreds more, but most are community uploads cut from someone else's recording
     (often a YouTube sound test). Read the pack's description; if it names a different recorder, get permission
     before publishing, and credit them either way.
3. **Cut the pack** from the project root (clips land in `public/sfx/keys/<pack>/`, ~1.5–2.5 MB a pack):
   ```bash
   node "$SKILL_DIR"/scripts/cut-pack.mjs topre-purple-hybrid-pbt          # a bundled MIT pack
   node "$SKILL_DIR"/scripts/cut-pack.mjs --dir ~/Downloads/pack my-pack    # an unpacked mechvibes.com zip
   ```
   Commit the cut clips with the video project only if the licence allows redistribution (MIT does, with its
   notice). Never commit a pack's zip into a public repo of skills or tools.
4. **Type with one timeline** for picture and sound:
   ```tsx
   import { useVideoConfig } from 'remotion';
   import { KeyClicks } from './components/KeyClicks';
   import { typingFrames } from './components/typing';

   const TEXT = '/room';
   export const Prompt: React.FC = () => {
     const { fps } = useVideoConfig();
     const at = typingFrames(TEXT, 90, fps, { cps: 9, seed: 'prompt' }); // frame of each character
     return (
       <>
         <TypedText text={TEXT} at={at} />                          {/* your renderer: char i shows from at[i] */}
         <KeyClicks at={at} text={TEXT} pack="sfx/keys/topre-purple-hybrid-pbt" volume={0.8} />
       </>
     );
   };
   ```
   Any component that reveals text by frame works: give it the same `at` array. Add `'\n'` to `text` for the
   return key, `'\b'` for backspace. The scene-primitives skill's `keyFrames()` output and the terminal-replay
   skill's recorded keystrokes can feed `at` directly. For typos, use `frames(text, start, fps, { typos: 0.03 })`
   from `rhythm.ts`: it returns `at` and the key sequence (with the slips and Backspaces) to pass as `text`.
5. **Mix it** under the rest of the soundtrack ([references/mixing.md](references/mixing.md)): keys are the
   foreground during typing, about 6–10 dB above an ambient bed; nothing plays over them but the bed.
6. **Verify** the render: loudness and onsets, with the commands in [references/mixing.md](references/mixing.md).
   Then listen on a phone speaker and on headphones; the release click should be audible but quieter.

## Notes

- `KeyClicks` picks the key from the character, so a run of letters uses many different recordings. A character
  with no key in the pack (an emoji) falls back to `KeyJ`.
- Frames quantize timing to 1/fps (33 ms at 30 fps). That is fine for presses; holds of 60–100 ms land 2–3
  frames later. At 60 fps the rhythm is finer.
- Use recorded packs only: synthesized clicks (noise bursts) don't convince.
- Model output streaming onto the screen is not typing: give it no key sounds.
- Keys keep sounding when the typed line is out of frame or cut around: the sound proves the typing while the
  picture moves on. Every key press the viewer sees should click, Enter on an approval included; check that none
  fell in a cut (remotion-terminal-replay's `keystrokes()` lists them in `warnings`).
