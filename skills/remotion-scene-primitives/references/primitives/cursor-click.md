# Cursor click

![Cursor click: start, middle, end](img/cursor-click.webp)

*Guide.* Red: the cursor gliding in, and the control's new state after the click. Blue: the control. Yellow: labels.

Input & interaction · kit: `assets/Cursor.tsx`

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
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** The cursor glides from `from` to the button, clicks at `clickAt` seconds, and the button's label changes. */
export const ClickStep: React.FC<{ from: [number, number]; to: [number, number]; clickAt?: number; label: [string, string] }> = ({
  from, to, clickAt = 1, label,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = clickAt * fps;
  const move = interpolate(frame, [c - 0.7 * fps, c], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const dip = interpolate(frame, [c, c + 3, c + 6], [0, 1, 0], clamp);
  const done = frame >= c + 2;
  return (
    <AbsoluteFill style={{ background: '#0b0c0d' }}>
      <div
        style={{
          position: 'absolute', left: to[0], top: to[1], translate: '-50% -50%', scale: 1 - 0.06 * dip,
          padding: '14px 26px', borderRadius: 10, fontFamily: "'Inter', sans-serif", fontSize: 28, fontWeight: 500,
          background: done ? '#1e2a22' : '#1c1d21', color: done ? '#7ee2a8' : '#f2f2f3',
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1)',
        }}
      >
        {done ? label[1] : label[0]}
      </div>
      <svg
        width={28} height={39} viewBox="0 0 20 28"
        style={{
          position: 'absolute', left: from[0] + (to[0] - from[0]) * move, top: from[1] + (to[1] - from[1]) * move,
          scale: 1 - 0.12 * dip, transformOrigin: '0 0', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.45))',
        }}
      >
        <path d="M1 1 L1 22 L6.5 17 L10 26 L13.5 24.5 L10 16 L17.5 16 Z" fill="#000" stroke="#fff" strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
    </AbsoluteFill>
  );
};
```

The kit's `Cursor` takes a list of `{t, x, y, click}` keys for a multi-stop path, and `pressAt()` gives the
target's pressed state on the same frames.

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