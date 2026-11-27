# Study a film yourself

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
   shot onto a primitive in the kit; for a move none covers, draft a new primitive file in the house format (looks
   like, use when, parameters, a usage example and *Customize*, variations, pairs with, seen in with deep links),
   build it as a shot (`assets/shots/<slug>.view.ts` with a `view()` that passes `motionReport()`, and
   `<slug>.tsx` rendering it), and add its guide. Passing the audit is the floor (a 1 px drift passes it); the
   test is that a still of the shot's frame 0 looks like a frame from the middle of a move.
5. **Fan out.** For a big playlist, give each subagent a few films (fetch, read, write their tables), then merge
   the tables into patterns yourself.
6. **Keep it local.** Storyboards are someone else's footage: keep them in a scratch directory, never commit them,
   never ship them in a skill. Cite moments as links (`[Film @ 0:12](https://www.youtube.com/watch?v=ID&t=12s)`);
   the schematic guides are what a skill ships.

`$SKILL_DIR` is the directory holding this skill's SKILL.md (`"$CLAUDE_PLUGIN_ROOT"` when installed as a plugin).
