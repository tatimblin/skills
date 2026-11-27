# Two-app split

![Two-app split: start, middle, end](img/two-app-split.webp)

*Guide.* Blue: the same record in both apps (light half, dark half), taking turns being bright. Red: the synced fields, lighting together.

Devices & integrations · shot: `assets/shots/two-app-split.tsx` (`TwoAppSplit`)

**Looks like.** The frame splits at a hard vertical seam: the left half white with the partner app's record card,
the right half black with your matching card. The cards take turns being bright (one dims to about 20%), then
the fields that sync light up on both sides together. No labels: the two looks say "two apps", the matching data
says "one record".

**Use when.** "The same record lives in both tools": CRM, support, chat and code-host integrations.

| Parameter | Default | Range and notes |
|---|---|---|
| split | 50 / 50, hard seam | arrives by a cut from a full-light frame |
| cards | 25% of frame width each, centred in their half | |
| emphasis swap | every 1 s, ease-in-out | dim to 0.2 |
| sync | matching fields brighten together, 0.3 s | |
| beat | 6-10 s | |

```tsx
import { TwoAppSplit } from './kit/shots/two-app-split';

<Sequence durationInFrames={8 * fps}>
  <TwoAppSplit left={<PartnerRecord />} right={<OurRecord />} every={1} syncAt={5} />
</Sequence>
```

**Customize.**
1. *Props:* `every` (seconds per emphasis swing), `syncAt` and `syncFor` (shot-clock seconds; 5 is 4 s after the
   cut), `dim`, `leftDrift` / `rightDrift` (each card's own px/s, so neither is parked), `lead`, `clock`.
2. *Slots:* `left` (the partner's light card) and `right` (yours): any UI. Drive the matching fields' highlight
   from `swingAt(t).sync` so they brighten together.
3. *Motion only:* `view(t, props)` in `two-app-split.view.ts` gives both cards as layers (drift, emphasis opacity).
4. *Copy and edit:* a hard seam, no gradient; the header lists the invariants.

**Variations.**
- *Match cut instead of a split:* the action in one app, a hard cut, the result in the other, properties popping
  in 0.3 s after the cut (see the cut vocabulary in [blur-through](blur-through.md)).
- *Partner interlude:* a light partner app between dark shots of yours, as an exposure flip.

**Pairs with.** [partner-lockup](partner-lockup.md), [dim-the-rest](dim-the-rest.md), [push-pull](push-pull.md).

**Seen in.** [Introducing the Linear Salesforce integration @ 0:15-0:27](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=15s) ·
[GitHub Copilot agent for Linear @ 0:15-0:24](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=15s) (light interlude) ·
[Linear Agent for Slack @ 0:10-0:11](https://www.youtube.com/watch?v=n30quJeLoYg&t=10s) (match cut).