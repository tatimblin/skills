# Phone macro

![Phone macro: start, middle, end](img/phone-macro.webp)

*Guide.* Vertical frames. Blue and yellow: messages on the phone screen, the camera travelling down it in a focus band. Red: glass controls popping in. Grey: bezel.

Devices & integrations · shot: `assets/shots/phone-macro.tsx` (`PhoneMacro`, `GlassPop`)

**Looks like.** The phone is never shown whole. The camera hovers over the screen at a steep tilt with a narrow
focus band; a rounded screen corner and a sliver of bezel at the frame edge are the only device cues. It travels
down the screen (header → composer → status → reply), then flips angle for the payoff. Typing uses the system
keyboard with enlarged key popups. The redesign variant shoots the phone like a product: low-angle rim-lit edge,
floating glass controls popping into place with spring overshoot.

**Use when.** Mobile apps and mobile features (the 2026 way); visual redesigns where the UI itself is the reveal.

| Parameter | Default | Range and notes |
|---|---|---|
| screen | 390 × 844 px native, scaled 2.8× | 2.5-3× |
| plane | rotateX 30°, rotateY -15°, rotateZ -10° | payoff flips to +10°, +10° |
| travel | down the screen over 3.5 s, linear | already moving at the cut |
| key popup | 5 frames per key, bubble 1.6× the key | |
| glass pop | spring `{damping: 12, stiffness: 180}`, scale 0.6 → 1 | stagger 0.5 s |

```tsx
import { GlassPop, PhoneMacro } from './kit/shots/phone-macro';

<Sequence durationInFrames={Math.round(3.5 * fps)}>
  <PhoneMacro fromY={120} toY={640} zoom={2.8} focus={50}
    screen={<ChatScreen>{[1.9, 2.5].map((at) => <GlassPop key={at} at={at}>…</GlassPop>)}</ChatScreen>} />
</Sequence>
```

**Customize.**
1. *Props:* `fromY` / `toY` (screen px the camera looks at, at clock 0 and on the last frame: a linear travel, no
   ease from rest), `zoom`, `tilt`, `turn`, `yaw` (flip turn and yaw for the payoff), `focus` (a band at % of
   frame height, or null), `band`, `blur`, `width` / `height` (the screen's native size), `lead`, `clock`.
2. *Slots:* `screen` is any UI at the phone's native size; `GlassPop` wraps any control (`at` on the shot clock).
3. *Motion only:* `view(t, props)` in `phone-macro.view.ts` gives the camera pose and focus; `popAt(t, at)` a pop.
4. *Copy and edit:* the phone is never shown whole; depth of field wraps the perspective container, never the
   plane; the header lists the invariants.

`backdrop-filter` is expensive in renders; keep glass elements few and small, or fake the frost with a slightly
lighter fill.

**Variations.**
- *Key popups:* for each typed character, a rounded bubble with the letter appears above its key for 5 frames;
  drive it from the same frame array as the typed text.
- *Face-on mockup (2025, light films):* the whole phone at 50% of frame height (the kit's `assets/PhoneFrame.tsx`:
  bezel, island, rim and a slab), drifting 15% of frame width over 2 s; content swaps by crossfade.

**Pairs with.** [depth-of-field](depth-of-field.md), [prompt-type-send](prompt-type-send.md), [agent-status](agent-status.md).

**Seen in.** [Coding Sessions on mobile @ 0:00-0:17](https://www.youtube.com/watch?v=QGeI2cI-S-g&t=0s) (Jul 2026) ·
[Mobile app redesign @ 0:00-0:11](https://www.youtube.com/watch?v=9IsOcWesym8&t=0s) (glass pops) ·
[Introducing Pulse @ 0:31-0:35](https://www.youtube.com/watch?v=mcWS9yiGzog&t=31s) (face-on mockup).