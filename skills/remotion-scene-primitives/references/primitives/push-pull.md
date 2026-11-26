# Push / pull camera (2D)

![Push / pull camera: start, middle, end](img/push-pull.webp)

*Guide.* Blue: the field in focus. Red: the crop the camera pushes to, then pulls back out of. Grey: the browser window.

Camera & planes

**Looks like.** A face-on view where the only camera is scale and position: it pushes from the whole window into
the field being edited in about half a second, follows the newest text, then pulls back to the whole page to
re-orient. No tilt, no blur except on the pull to black. The 2025 flat look, and the right look inside a
third-party app.

**Use when.** Demos in someone else's UI (chat clients, CRMs), websites (push into one section of a page),
walkthroughs, or any time the viewer needs both the detail and where it lives.

| Parameter | Default | Range and notes |
|---|---|---|
| push | 0.5 s, `bezier(0.16, 1, 0.3, 1)` | ease-out into the detail |
| pull-back | 1-1.5 s, `bezier(0.65, 0, 0.35, 1)` | ease-in-out; works as a reveal |
| zoom | 1 ↔ 2.5 | macro up to 3-4 |
| hold between moves | 1-2 s | keep a slight 1-2% drift during holds; a hold only for a payoff |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

/** Camera keys: at `t` seconds, content point (x, y) is at frame centre at `zoom`. */
export type CamKey = { t: number; x: number; y: number; zoom: number };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const Camera2D: React.FC<{ keys: CamKey[]; children: React.ReactNode }> = ({ keys, children }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const times = keys.map((k) => k.t * fps);
  const at = (pick: (k: CamKey) => number) =>
    interpolate(frame, times, keys.map(pick), { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const zoom = at((k) => k.zoom);
  const x = at((k) => k.x);
  const y = at((k) => k.y);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <div
        style={{
          position: 'absolute',
          transformOrigin: '0 0',
          // Order matters (move, then scale about the origin), so this one is a transform string.
          transform: `translate(${width / 2 - x * zoom}px, ${height / 2 - y * zoom}px) scale(${zoom})`,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};
```

Usage: `keys={[{t: 0, x: 960, y: 540, zoom: 1}, {t: 0.5, x: 700, y: 820, zoom: 2.4}, {t: 3, x: 720, y: 760,
zoom: 2.5}, {t: 4.2, x: 960, y: 540, zoom: 1}]}`. Times must strictly increase. Render the UI at 2× its
natural size and zoom less if text goes soft at high zoom.

**Every key is a stop.** `interpolate` with one easing over several keys eases each segment, so this camera
comes to rest at every key: right for push → hold → pull, the 2025 face-on look inside a third-party app, and
wrong for a teaser, where the camera should never park. For a path through keys, use `glidePt(s, keys)` and
`spline(s, keys)` from `assets/path.ts` for x, y and zoom: a monotone curve with continuous speed through every
key.

**Variations.**
- *Window on black, bookends:* the whole window small and offset (scale 0.6) on black with a diagonal light
  streak, pushed to 1.0 in 1.5 s ease-out at the start, pulled to 0.75 with a slight rotateY 5-10° and faded at
  the end. See [window-chrome](window-chrome.md).
- *Hero card pull-back:* one entity card floats alone, its numbers roll
  (`Math.round(interpolate(f, [a, b], [8, 16]))` over 0.6 s), then the camera pulls 1.6 → 1 as the board fades
  in around it, staggered by distance from the card.
- *Spring camera:* `spring({damping: 30, stiffness: 120})` per key for a snappier chat-client feel.

**Pairs with.** [prompt-type-send](prompt-type-send.md), [cursor-click](cursor-click.md),
[two-app-split](two-app-split.md), [stream-in](stream-in.md).

**Seen in.** [Linear MCP for product management @ 0:00-0:33](https://www.youtube.com/watch?v=4E3vqKK4nm0&t=0s) (crop-zoom on a chat client), [0:34-0:41](https://www.youtube.com/watch?v=4E3vqKK4nm0&t=34s) (pull-out) ·
[Linear for Microsoft Teams @ 0:00-0:01](https://www.youtube.com/watch?v=dailmhIBBUI&t=0s), [0:13-0:14](https://www.youtube.com/watch?v=dailmhIBBUI&t=13s) (window on black) ·
[Introducing the Linear Salesforce integration @ 0:31-0:36](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=31s), [0:55-0:58](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=55s) ·
[Customer requests on projects and issues @ 0:28-0:37](https://www.youtube.com/watch?v=plk98O3JUA8&t=28s) (hero card, number roll, board) ·
[Introducing Linear For Agents @ 0:12](https://www.youtube.com/watch?v=sbwOQV5zY34&t=12s) (push to 1.3×).