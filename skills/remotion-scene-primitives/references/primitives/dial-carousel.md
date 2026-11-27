# Instrument dial with a label carousel

![Instrument dial with a label carousel: start, middle, end](img/dial-carousel.webp)

*Guide.* Blue: the dial and its bead. Red: the readout that swaps, and one tick so the detent turn shows. Yellow: the caption lying on the dial.

Diagrams & abstract · shot: `assets/shots/dial-carousel.tsx` (`DialCarousel`)

**Looks like.** A huge ring with radial ticks seen from a low angle, so only its top arc shows, spanning the frame
like a horizon. One glowing bead sits on the rim at dead centre. Above it, a big monospace readout swaps every
second and a half to list examples; below it, a small caption lies on the dial plane. The dial never stops
turning: it quickens a few degrees at each swap like a detent, so ticks keep passing under the bead.

**Use when.** Listing many inputs of an abstract feature (triggers, events, integrations): "it listens for all of
these".

| Parameter | Default | Range and notes |
|---|---|---|
| ring | 2400 px diameter, centre 1200 px below frame centre | much larger than the frame |
| plane | rotateX 62° | 60-65° |
| label swap | every 1.5 s, 0.15 s crossfade | 1-2 s |
| detent | 4° per step, pulse 0.6 | a steady turn that quickens at each swap and never stops (no ease to rest) |
| bead | 8 px white, `box-shadow 0 0 8px #fff` | |
| readout | mono caps, 4% of height, 0.12em | caption 1.2%, 0.3em, grey |

```tsx
import { DialCarousel } from './kit/shots/dial-carousel';

<Sequence durationInFrames={6 * fps}>
  <DialCarousel labels={['ISSUE CREATED', 'PR MERGED', 'SLA BREACHED', 'CYCLE ENDS']} caption="WHEN THIS HAPPENS" every={1.5} />
</Sequence>
```

**Customize.**
1. *Props:* `labels`, `caption`, `start` and `every` (shot-clock seconds of the first swap and between swaps; the
   default `start` 0.8 puts the first readout mid-entry at the cut), `detent` (deg per swap) and `pulse` (how
   much faster the dial turns at a swap, below 1 so it never stops), `fade`, `rise`, `push`, `lead`, `seconds`,
   `clock`, `size`, `perspective`.
2. *Slots:* `renderLabel`, `renderCaption`, `bead`, `stroke`, `tick` (tick and rim width, px) and `mark` (one
   tick in a colour, to show the turn).
3. *Motion only:* `view(t, props)` in `dial-carousel.view.ts` gives the push, the dial's angle and each readout's
   fade and rise; `dialTurn()` and `stepAt()` are exported.
4. *Copy and edit:* the dial carries its speed through every swap (no clamp, no rest between labels) and the push
   is unclamped; the headers list the invariants.

Only the top 700 px of the ring are rendered, so no part of the plane swings behind the camera (a CSS plane
that crosses the perspective distance glitches). Raise `perspective` or lower the tilt for a flatter horizon.

**Variations.**
- *Exit with a whip:* swing to a steep close angle on the rim (see [whip](whip.md)) and continue as an
  [orbit ring](orbit-ring.md) where a comet fires the actions.
- *Mask slide-up:* swap a label by sliding the new one up from its baseline inside an `overflow: hidden` box.

**Pairs with.** [whip](whip.md), [orbit-ring](orbit-ring.md), [end-card](end-card.md).

**Seen in.** [Loops updates @ 0:00-0:07](https://www.youtube.com/watch?v=eQirSQ6Vpkw&t=0s) (Sep 2026: four trigger labels on the dial, then a whip into the actions).