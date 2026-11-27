# Partner lockup

![Partner lockup: start, middle, end](img/partner-lockup.webp)

*Guide.* Blue: your mark. Red: the partner's mark sliding in while yours makes room. Yellow: the names line.

End cards · shot: `assets/shots/partner-lockup.tsx` (`PartnerLockup`)

**Looks like.** Your mark alone at centre; the partner's mark slides in to its left while yours shifts right to
make room, and "Partner × You" fades in underneath with a lighter ×. The integration film's variant opens and
closes on two app icons in white rounded tiles with a row of chevrons between them lighting up in sequence,
then the tiles slide together into your lockup.

**Use when.** Integration and partner launches, before (or instead of) the standard lockup. Use the partner's
mark only with their permission and per their brand guidelines.

| Parameter | Default | Range and notes |
|---|---|---|
| partner in | approach, tau 0.35 s: translateX -20 → 0, opacity, on a 12 px/s drift | mid-slide at the cut |
| your mark shift | half the partner's width + gap | same curve |
| names line | 0.3 s after, × at 50% opacity | |
| chevrons | 3, stagger 0.15-0.2 s, opacity 0.2 → 1 → 0.2 | loop |
| tiles | white, radius 22, `0 8px 24px rgba(0,0,0,.08)` | light ground only |

```tsx
import { PartnerLockup } from './kit/shots/partner-lockup';

<Sequence durationInFrames={2 * fps}>
  <PartnerLockup ours={<OurMark />} theirs={<PartnerMark />} ourName="Acme" theirName="Partner" size={96} />
</Sequence>
```

**Customize.**
1. *Props:* `at` (shot-clock seconds the slide starts: 0.7 puts the partner's mark mid-slide at the cut), `tau`,
   `size`, `from` (px the partner's mark travels in), `drift` (the pair's shared px/s, in the slides' direction),
   `namesAfter`, `namesFor`, `lead`, `clock`.
2. *Slots:* `ours` and `theirs` are the marks; `names` replaces the "Theirs × Ours" line with any node.
3. *Motion only:* `view(t, props)` in `partner-lockup.view.ts` gives both marks (objects) and the names (a reveal).
4. *Copy and edit:* the slides are approach() curves on a drift, never a dead stop; the header lists the
   invariants.

**Variations.**
- *App-tile flow:* two tiles about 10% of frame height apart by one tile width; three chevrons between them with
  opacity `interpolate((frame - i * 5) % 30, [0, 6, 20], [0.2, 1, 0.2])`; at the close the chevrons point both
  ways and the tiles slide to centre (2 s ease-in-out) and crossfade into your lockup.
- *Partner logo first:* the partner's logo appears large and scales down into its tile over 1 s.
- *Skip it:* dark films with partners often end on your lockup alone; the partner appears in the demo instead.

**Pairs with.** [end-card](end-card.md), [two-app-split](two-app-split.md), [rolling-word](rolling-word.md).

**Seen in.** [Cursor cloud agents for Linear @ 0:30-0:32](https://www.youtube.com/watch?v=1h_KVdzL7jE&t=30s) (light ground) ·
[Introducing the Linear Salesforce integration @ 0:03-0:10](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=3s) and [1:43-1:52](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=103s) (tiles).