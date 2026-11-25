# Two-app split

![Two-app split: start, middle, end](img/two-app-split.webp)

*Guide.* Blue: the same record in both apps (light half, dark half), taking turns being bright. Red: the synced fields, lighting together.

Devices & integrations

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
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Cards alternate emphasis every `every` seconds until `syncAt`, then both stay lit. */
export const TwoAppSplit: React.FC<{ left: React.ReactNode; right: React.ReactNode; every?: number; syncAt?: number }> = ({ left, right, every = 1, syncAt = 4 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  // 0 = left bright, 1 = right bright; eased swing each `every` seconds.
  const phase = (t / every) % 2;
  const swing = Easing.bezier(0.65, 0, 0.35, 1)(phase < 1 ? phase : 2 - phase);
  const sync = interpolate(frame, [syncAt * fps, (syncAt + 0.3) * fps], [0, 1], clamp);
  const lit = (bright: number) => 0.2 + 0.8 * Math.max(bright, sync);
  return (
    <AbsoluteFill style={{ flexDirection: 'row' }}>
      <div style={{ flex: 1, background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ opacity: lit(1 - swing) }}>{left}</div>
      </div>
      <div style={{ flex: 1, background: '#000000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ opacity: lit(swing) }}>{right}</div>
      </div>
    </AbsoluteFill>
  );
};
```

**Variations.**
- *Match cut instead of a split:* the action in one app, a hard cut, the result in the other, properties popping
  in 0.3 s after the cut (see the cut vocabulary in [blur-through](blur-through.md)).
- *Partner interlude:* a light partner app between dark shots of yours, as an exposure flip.

**Pairs with.** [partner-lockup](partner-lockup.md), [dim-the-rest](dim-the-rest.md), [push-pull](push-pull.md).

**Seen in.** [Introducing the Linear Salesforce integration @ 0:15-0:27](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=15s) ·
[GitHub Copilot agent for Linear @ 0:15-0:24](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=15s) (light interlude) ·
[Linear Agent for Slack @ 0:10-0:11](https://www.youtube.com/watch?v=n30quJeLoYg&t=10s) (match cut).