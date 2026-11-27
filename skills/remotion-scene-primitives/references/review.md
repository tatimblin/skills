# Review your own cut

Before showing a cut, run this on it and fix what fails. Checks 1-3, 6 and 7 are computed: write the composition so
everything a frame shows comes from pure functions, one `view(t)` per shot (the shots' own, or your
`frameView(t) → { pose, focus, layers }`), and run `motionReport(view, { frames, fps, lead, beats })` from
`assets/audit.ts` on each (in node, or in `calculateMetadata`). `formatReport()` prints the numbers: "the window
waits for the camera" becomes `FAIL static: object "window" is static while the camera moves`.

**The audit is a floor, not the test.** A 1 px drift passes it, and a `stepped` layer over a screen that doesn't
change passes it too. The real test is a still: render frame 0 of each shot and ask whether it looks like a frame
taken from the middle of a move. If it looks like a picture waiting to start, it fails, whatever the report says.

Give each layer a `kind`. `object` (the default: a window, card, phone) must keep moving through the shot.
`reveal` (a row, word, chip) arrives and may rest. `stepped` is for content that changes in discrete steps, such as a
recorded terminal screen (a 30 Hz take played at 60 fps), where every new screen would count as one more move.
Encode it as a field that changes on each step, for example `{ id: 'screen', kind: 'stepped', x: indexOfShownFrame }`.
It skips the move, velocity and rest checks. Instead, `hold` fails it when it shows one step for longer than
`maxHold` ms (default 120; set it per layer or in the options). A `stepped` layer counts as content for
`content-paused`. `audit.ts` imports `./path`, so keep it next to `path.ts` (as `cp -R assets src/kit` does).

1. **Shots that start from rest.** `start-at-rest` / `end-at-rest`: the camera's or an object's speed on the first
   or last frame is under 5% of its peak (an ease from rest, an approach with no drift). Fail, unless it is the
   film's last frame. `content-paused` / `static`: no reveal or stepped layer in flight in the first 0.1 s, or an
   object parked while the camera moves: the paused-scene bug. `hold`: a `stepped` layer (a replayed screen) holds
   one step longer than `maxHold` (120 ms by default), so it reads as a freeze. Passing all of these is necessary,
   not sufficient: then look at the frame-0 still (above).
2. **Direction changes.** `reversal`: a velocity sign change in any camera field or object path. Fail unless the
   script names it as the one exception.
3. **Moves per object per shot.** `moves`: runs of motion separated by stillness. More than one is a fail. Not
   applied to `stepped` layers: their steps are judged by `hold` instead.
4. **Racks.** The report counts focus moves (`focus.racks`, `focus.travel`): more than one per shot, or about
   three per 30 s, needs a payoff named for each.
5. **Emphasis budget.** Count macros, push-ins on a payoff, whips and holds. Name each one's payoff; cut any that
   only make a string readable.
6. **Rigid groups.** `rigid`: two layers whose per-frame deltas are equal on every frame move as one; give each
   its own path.
7. **Timed to the edit.** `camera-on-beat`: pass the beats' times as `beats` and the report fails any change in
   the camera's move (`kinks`, where a key bends it) within two frames of one. Move the key off, or justify it.
8. **Dead time.** List every stretch where nothing new appears for more than about 0.6 s outside a payoff, and
   trim it. Shorter is better: look for cuts every round, unasked. Stop trimming when the next cut would cut into
   a payoff: the beat that must read keeps the time it needs to read.
9. **9:16 composition.** Windows narrow and page-like? Do they overlap? Does the front window cover most of the
   back one? Are stacked windows the same size? Any empty window area that could be cropped? (See
   [recipes.md](recipes.md#aspect-ratios-and-916).)
10. **End.** Does anything lift, settle or turn in the last two seconds? Is there a card the film didn't need?
