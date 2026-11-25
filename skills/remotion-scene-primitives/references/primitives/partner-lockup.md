# Partner lockup

![Partner lockup: start, middle, end](img/partner-lockup.webp)

*Guide.* Blue: your mark. Red: the partner's mark sliding in while yours makes room. Yellow: the names line.

End cards

**Looks like.** Your mark alone at centre; the partner's mark slides in to its left while yours shifts right to
make room, and "Partner × You" fades in underneath with a lighter ×. The integration film's variant opens and
closes on two app icons in white rounded tiles with a row of chevrons between them lighting up in sequence,
then the tiles slide together into your lockup.

**Use when.** Integration and partner launches, before (or instead of) the standard lockup. Use the partner's
mark only with their permission and per their brand guidelines.

| Parameter | Default | Range and notes |
|---|---|---|
| partner in | 0.4 s: translateX -20 → 0, opacity | spring `{damping: 200}` |
| your mark shift | half the partner's width + gap | same spring |
| names line | 0.3 s after, × at 50% opacity | |
| chevrons | 3, stagger 0.15-0.2 s, opacity 0.2 → 1 → 0.2 | loop |
| tiles | white, radius 22, `0 8px 24px rgba(0,0,0,.08)` | light ground only |

```tsx
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const PartnerLockup: React.FC<{ ours: React.ReactNode; theirs: React.ReactNode; ourName: string; theirName: string; at?: number; size?: number }> = ({
  ours, theirs, ourName, theirName, at = 0.6, size = 96,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - at * fps, fps, config: { damping: 200 } });
  const names = interpolate(frame, [(at + 0.3) * fps, (at + 0.7) * fps], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const gap = size * 0.5;
  return (
    <AbsoluteFill style={{ background: '#000', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <div style={{ position: 'absolute', inset: 0, opacity: p, translate: `${-(size + gap) / 2 - (1 - p) * 20}px 0px` }}>{theirs}</div>
        <div style={{ position: 'absolute', inset: 0, translate: `${((size + gap) / 2) * p}px 0px` }}>{ours}</div>
      </div>
      <div style={{ marginTop: size * 0.45, opacity: names, fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: size * 0.4, color: '#f2f2f3' }}>
        {theirName} <span style={{ opacity: 0.5 }}>×</span> {ourName}
      </div>
    </AbsoluteFill>
  );
};
```

**Variations.**
- *App-tile flow:* two tiles about 10% of frame height apart by one tile width; three chevrons between them with
  opacity `interpolate((frame - i * 5) % 30, [0, 6, 20], [0.2, 1, 0.2])`; at the close the chevrons point both
  ways and the tiles slide to centre (2 s ease-in-out) and crossfade into your lockup.
- *Partner logo first:* the partner's logo appears large and scales down into its tile over 1 s.
- *Skip it:* dark films with partners often end on your lockup alone; the partner appears in the demo instead.

**Pairs with.** [end-card](end-card.md), [two-app-split](two-app-split.md), [rolling-word](rolling-word.md).

**Seen in.** [Cursor cloud agents for Linear @ 0:30-0:32](https://www.youtube.com/watch?v=1h_KVdzL7jE&t=30s) (light ground) ·
[Introducing the Linear Salesforce integration @ 0:03-0:10](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=3s) and [1:43-1:52](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=103s) (tiles).