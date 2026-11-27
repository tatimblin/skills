# Push / pull camera (2D)

![Push / pull camera: start, middle, end](img/push-pull.webp)

*Guide.* Blue: the field in focus. Red: the crop the camera pushes to, then pulls back out of. Grey: the browser window.

Camera & planes · shot: `assets/shots/push-pull.tsx` (`Camera2D`)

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
| hold between moves | 1-2 s | keep a 1-2% drift during holds (the last key's carry); a hold only for a payoff |
| lead | 1 s | the push is under way on frame 0 |

```tsx
import { Camera2D } from './kit/shots/push-pull';

<Sequence durationInFrames={3.4 * fps}>
  <Camera2D keys={[{ t: 0, x: 960, y: 540, zoom: 1 }, { t: 1.4, x: 1150, y: 680, zoom: 2.3 }, { t: 4.4, x: 1260, y: 730, zoom: 2.5 }]}>
    <Page /> {/* laid out at native size from its top-left */}
  </Camera2D>
</Sequence>
```

**Customize.**
1. *Props:* `keys` (`{ t, x, y, zoom }`: at `t` on the shot clock, content point (x, y) is at frame centre;
   frame 0 is `lead`, 1 s, so the push above is under way at the cut), `seconds`, `lead`, `clock`, `background`.
2. *Slot:* `children` is the content: a page, a third-party app, a window on a 1920 × 1080 board. The camera
   centres on its own box, so it frames correctly inside any container.
3. *Motion only:* `view(t, props)` in `push-pull.view.ts` gives the pose (`x`, `y`, `zoom`) on a monotone spline.
4. *Copy and edit:* keep one move per shot (a push that keeps drifting, or a pull that keeps widening); the
   header lists the invariants.

Times must strictly increase. Render the UI at 2× its natural size and zoom less if text goes soft at high zoom.
Push and pull-back are two shots (or a cut between them): out and back in one shot is a reversal.

**Never a stop on a key.** `Camera2D` glides through its keys on `spline()` (`assets/path.ts`) with carry
ends: continuous speed through every key, moving on the first and last frame. The 1.x snippet eased each segment
with `interpolate`, so it came to rest at every key; for the 2025 push → hold → pull inside a third-party app, cut
between a push shot and a pull shot instead, each still drifting.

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