# Licensing key sounds

A key sound in a published video is a recording someone made. Know whose it is before you publish.

## The Mechvibes bundled packs: MIT

The packs in `soundpacks/keyboard/` of https://github.com/hainguyents13/mechvibes are covered by that repository's
MIT License (pack author "Mechvibes"). `cut-pack.mjs` fetches them at a pinned commit and records the source, `licence: "MIT"` and
`publishable: true` in each pack's `keys.json`. Use them in any video, commercial included; keep the MIT notice with the clips, e.g. in
the project's CREDITS file:

```
Keyboard sounds: Mechvibes sound packs (https://github.com/hainguyents13/mechvibes), MIT License,
Copyright (c) 2026 Hải Nguyễn. <the full MIT permission notice>
```

## mechvibes.com library packs: check each one

The library at https://mechvibes.com/sound-packs is community uploads. A pack page shows an author (the person who
built the pack) and a description. Often the description says the sounds were "extracted from a sound test video"
and credits a YouTube channel. Then:

- The recording belongs to that channel, not to the pack author, and usually has no licence.
- Using it in your own Mechvibes app is the intended use; publishing it in a video is redistribution.
- Ask the recorder for permission (most reviewers reply to a short, specific request), and credit them on screen
  or in the description, e.g. "Keyboard sound: <channel> (<site>)".
- Until they say yes, use the pack for drafts only and publish with an MIT pack.

A `--dir` pack's `keys.json` says `publishable: false` until you cut it with `--licence` (what the recorder granted)
and `--publishable`. Record what you used, where it came from and what permission you have, in the video project's
CREDITS file.

## Never

- Rip audio from YouTube or another platform yourself.
- Commit a pack's zip or audio into a public repository of tools or skills; ship the script, not the sounds.
