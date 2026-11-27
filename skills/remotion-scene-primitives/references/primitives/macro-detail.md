# Macro detail (one control as the hero)

![Macro detail: start, middle, end](img/macro-detail.webp)

*Guide.* Blue: the control at macro. Red: the indicator sliding to the new option. Yellow: option labels; grey: neighbours in blur.

Camera & planes · shot: `assets/shots/macro-detail.tsx` (`SegmentedMacro`)

**Looks like.** An extreme close-up of one button, toggle, pill or line of text, filling 30-60% of the frame
width with its neighbours falling into blur. The beat is a single state change: a segmented control slides from
"Diff" to "Guide", a status icon fills, a button presses. Native UI type at 3-4× reads as a headline.

**Use when.** The feature is one control or one state change: as the one macro of a film, when a single control
is the feature. A payoff usually reads in a normal framing; a macro per beat makes everything a highlight.

| Parameter | Default | Range and notes |
|---|---|---|
| scale | 3.2× native | 2.5-4; render the control at 2× and scale less if soft |
| indicator slide | 0.25 s | spring `{damping: 200}` or `bezier(0.16, 1, 0.3, 1)` |
| icon/colour swap | 0.2 s crossfade | |
| press | scale 1 → 0.97 → 1 over 6 frames | |
| shot length | 1.5-3 s | |
| push, drift | +2%/s, 8 px/s | the control is never parked, even before the switch |

```tsx
import { SegmentedMacro } from './kit/shots/macro-detail';

<Sequence durationInFrames={2 * fps}>
  <SegmentedMacro options={['Diff', 'Guide', 'Files']} from={0} to={1} switchAt={1.8} scale={3.2} />
</Sequence>
```

**Customize.**
1. *Props:* `from`/`to` (option indices), `switchAt` and `slide` (shot-clock seconds: frame 0 is `lead`, 1 s, so
   1.8 switches 0.8 s in), `scale` and `push` (a slow push the whole shot), `drift` (px/s), `width`/`height`/`pad`
   and the colours `track`, `indicator`, `text`, `muted`, `clock`.
2. *Slots:* `options` are any nodes (labels, icons); `around` draws the neighbours behind the control.
3. *Motion only:* `view(t, props)` in `macro-detail.view.ts` gives the control's push and drift as a layer and the
   indicator's `index`; drive your own control (a toggle, a status icon) from it.
4. *Copy and edit:* the switch is the one thing that begins on screen; everything else is already moving at the
   cut. The header lists the invariants.

Wrap it in a tilted plane (tilt about 25°, turn -12°) and a focus band so the neighbours blur.

**Variations.**
- *Hero line:* the key sentence of the answer at macro (one line ≈ 40-60% of frame width), tilt ≈ 30°, turn
  -15 to -20°, slow push, blur 8+ px at the edges. It replaces a separate headline card.
- *Sidebar arrival:* open on the app's sidebar corner; a new nav item grows in (`maxHeight` 0 → 28 px and opacity
  over 0.4 s ease-out), its selection highlight fades in 0.3 s later, then the camera follows into that view.
- *Logo carousel over the control:* partner logos swap above one macro control (crossfade with blur, about 1 s
  each) while the control pulls back 1.3 → 1.0 over 2 s.
- *Glowing button:* in a stylised film, `drop-shadow(0 0 12px accent)` on the primary button after a pull-back.

**Pairs with.** [tilted-plane](tilted-plane.md), [depth-of-field](depth-of-field.md),
[cursor-click](cursor-click.md), [rolling-word](rolling-word.md).

**Seen in.** [Introducing Linear Diffs @ 0:00-0:02](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=0s) (sidebar item), [0:13-0:14](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=13s), [0:24-0:27](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=24s), [0:39-0:44](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=39s) ·
[Introducing Linear Agent @ 0:41-0:45](https://www.youtube.com/watch?v=mRql2VJ99gM&t=41s) (hero line) ·
[Introducing Code Intelligence @ 0:19-0:21](https://www.youtube.com/watch?v=eKDf7I0TYpg&t=19s) ·
[Deeplink to AI coding tools @ 0:00-0:02](https://www.youtube.com/watch?v=Cz52m0vRggk&t=0s) (logos over a control) ·
[Cursor cloud agents for Linear @ 0:27-0:29](https://www.youtube.com/watch?v=1h_KVdzL7jE&t=27s) ·
[Product Intelligence @ 0:19-0:20](https://www.youtube.com/watch?v=rGvQ_rnCmyc&t=19s) (chips, tilted, no cursor).