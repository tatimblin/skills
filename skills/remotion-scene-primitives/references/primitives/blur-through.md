# Blur through (and the other cuts)

![Blur through: start, middle, end](img/blur-through.webp)

*Guide.* Blue: shot A, smearing out. Red: shot B, resolving in out of the same blur.

Transitions · shot: `assets/shots/blur-through.tsx` (`BlurThrough`)

**Looks like.** The outgoing shot smears into a heavy blur and fades while the next resolves out of the same blur.
Half a second. The house uses it only into and out of black, between two screens of the same app, and for every
end-card beat. Everything else is a hard cut.

**Use when.** Fading up from black at the start, down to black before the end cards, and between end-card beats.
For shot-to-shot inside a demo, cut hard (see the cut vocabulary below).

| Parameter | Default | Range and notes |
|---|---|---|
| length | 0.45 s | 12-15 frames at 30 fps |
| peak blur | 20 px | 12-20 |
| curve | `bezier(0.65, 0, 0.35, 1)` | |
| fade to black | 0.7 s, then 0.5-1 s of pure black | the beat before the end cards |

```tsx
import { BlurThrough } from './kit/shots/blur-through';

<Sequence durationInFrames={Math.round(2.15 * fps)}>
  <BlurThrough a={<InboxShot />} b={<ResultShot />} aSeconds={1.2} bSeconds={1.4} overlap={0.45} />
</Sequence>
```

**Customize.**
1. *Props:* `aSeconds`, `bSeconds` (on screen), `overlap` (the crossfade), `blur` (peak px), `aDrift` / `bDrift`
   (each side's own px/s and push per second, so neither freezes while it blurs), `lead` (1 s: both are already
   drifting at the cut), `clock`.
2. *Slots:* `a` and `b` are whole shots; each sits in its own Sequence, so its content's frame 0 is where it
   first appears.
3. *Motion only:* `view(t, props)` in `blur-through.view.ts` gives both sides as layers (drift, push, opacity);
   `crossAt(t)` is the crossfade alone, for a `@remotion/transitions` presentation of your own.
4. *Copy and edit:* keep the black ground outside the blurred layers; the header lists the invariants.

With `@remotion/transitions` installed, the same look is a custom presentation in a `<TransitionSeries>`
(outgoing `blur(0 → 20px)` + opacity, incoming mirrored).

**The cut vocabulary** (what to use instead, most of the time). A shot lasts as long as its action; cut when the
story moves on.
- *Travel through:* the camera keeps moving past one window to find the next, already in motion
  ([travel-through](travel-through.md)). Try this first.
- *Hard cut on action:* the next shot opens already moving. Changing the crop and the angle on each cut (flip the
  sign of yaw or roll) is the 16:9 launch habit, not a rule. No dissolves between UI shots.
- *Black beat:* 0.5-1 s of pure black between the demo and the end cards.
- *Exposure flip:* a hard cut from the dark world to a bright one (problem → solution, your app → a partner's
  light app) and back. Optionally a 2-frame white flash at 60%.
- *Match cut across apps:* an action in one app (a mention, a link click) cuts straight to its result in the
  other; the data visibly matches and the destination's properties pop in 0.3 s after the cut.

**Pairs with.** [travel-through](travel-through.md), [end-card](end-card.md), [title-card](title-card.md), [whip](whip.md).

**Seen in.** [Introducing Linear For Agents @ 0:19](https://www.youtube.com/watch?v=sbwOQV5zY34&t=19s) ·
[Introducing the Linear Salesforce integration @ 0:10](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=10s) ·
the end cards of every 2026 film ·
[GitHub Copilot agent for Linear @ 0:15](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=15s) and [0:24](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=24s) (exposure flip, match cut) ·
[Linear Agent for Slack @ 0:10-0:11](https://www.youtube.com/watch?v=n30quJeLoYg&t=10s) (match cut) ·
[Trigger Linear Loops from GitHub @ 0:20-0:23](https://www.youtube.com/watch?v=pFrfBKiMCXQ&t=20s) (dim to black, black beat).