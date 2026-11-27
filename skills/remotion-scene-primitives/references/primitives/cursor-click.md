# Cursor click

![Cursor click: start, middle, end](img/cursor-click.webp)

*Guide.* Red: the cursor gliding in, and the control's new state after the click. Blue: the control. Yellow: labels.

Input & interaction · shot: `assets/shots/cursor-click.tsx` (`ClickStep`) · kit: `assets/Cursor.tsx`

**Looks like.** The standard macOS arrow glides to a control on an ease-in-out curve, clicks with a tiny scale
dip (no ripple, no halo), and the control changes state ("Enable" → "Enabled", a menu opens, a card moves
column). It holds half a second after the click before the cut. One or two clicks per film, at most.

**Use when.** A manual step a person really does: a settings toggle, add to cart, publish, assign, open a link.

| Parameter | Default | Range and notes |
|---|---|---|
| glide | 0.7 s | 0.6-0.8 s, `bezier(0.65, 0, 0.35, 1)` |
| click dip | cursor scale 1 → 0.88 → 1 over 6 frames | button 1 → 0.94 → 1 |
| state change | instant or 0.15 s fade | |
| hold after | 0.5 s | |
| cursor size | 28 px at 1080p | scale with the UI when zoomed |

```tsx
import { ClickStep } from './kit/shots/cursor-click';

<Sequence durationInFrames={1.8 * fps}>
  <ClickStep from={[420, 860]} to={[1010, 560]} clickAt={1.5} label={['Connect', 'Connected']}>
    <SettingsPage />
  </ClickStep>
</Sequence>
```

**Customize.**
1. *Props:* `from`, `to`, `clickAt` and `travel` (shot-clock seconds; by default the cursor is already gliding at
   the cut and clicks 0.5 s in), `lead` (1 s), `size`, `fill`, `stroke`, `background`, `clock`.
2. *Slots:* `children` is the UI under the cursor; `target({ done, press })` draws the clicked element (centred on
   `to`) instead of the default `label` button.
3. *Motion only:* `view(t, props)` in `cursor-click.view.ts` gives the cursor's position (a reveal: it arrives
   and rests), `press` (0-1) and `done`.
4. *Copy and edit:* cursor and target share `press`; the header lists the invariants.

The kit's `Cursor` takes a list of `{t, x, y, click}` keys (shot-clock seconds, `lead` 1 s) for a multi-stop path,
and `pressAt(keys, t)` gives the target's pressed state at the same clock time.

**Variations.**
- *Macro click:* the element at 3-6× scale, cropped by the frame; right after the click, pull back 2.5 → 1 over
  1 s to reveal where it lives ([push-pull](push-pull.md)).
- *Walkthrough chain:* one step per second in a settings flow (integration films only; teasers stay at one or two).
- *Drag:* lift the card (scale 1.03, rotate 2°, deeper shadow), move it on the same eased curve, drop.

**Pairs with.** [menu-pop](menu-pop.md), [macro-detail](macro-detail.md), [push-pull](push-pull.md).

**Seen in.** [Cursor cloud agents for Linear @ 0:15-0:20](https://www.youtube.com/watch?v=1h_KVdzL7jE&t=15s) ·
[Deeplink to AI coding tools @ 0:03-0:08](https://www.youtube.com/watch?v=Cz52m0vRggk&t=3s) ·
[Introducing Linear For Agents @ 0:04](https://www.youtube.com/watch?v=sbwOQV5zY34&t=4s), [0:17](https://www.youtube.com/watch?v=sbwOQV5zY34&t=17s), [0:24](https://www.youtube.com/watch?v=sbwOQV5zY34&t=24s) ·
[Introducing the Linear Salesforce integration @ 0:29-0:31](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=29s), [0:46-0:54](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=46s) ·
[Introducing Pulse @ 0:03-0:04](https://www.youtube.com/watch?v=mcWS9yiGzog&t=3s) (macro sidebar click).