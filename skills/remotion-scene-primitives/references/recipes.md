# Recipes

Three complete films as beat lists, plus the composition skeleton they share. Times in seconds at 30 fps. Product
names and copy are placeholders: put your product's real screens and lines in their place.

## 1. A web app's feature launch, 30 s, 16:9 (tilted)

The story: a person asks the app for something in one input, and it does a piece of work they used to do by hand.
Depth language: tilted, one browser window lying back on black as a slab, a focus band.

| Time | Beat | Primitive and settings |
|---|---|---|
| 0.0-0.8 | Fade up from black onto the window already tilted and drifting, camera close on the sidebar | [tilted-plane](primitives/tilted-plane.md) tilt 30°, turn -12°, yaw -15°, zoom 1.6; [window-chrome](primitives/window-chrome.md) `BrowserChrome` pt 1.8, depth 3%; [depth-of-field](primitives/depth-of-field.md) band 16%, blur 7 px |
| 0.4-2.0 | The feature's new nav item grows in; its selection fades in | [macro-detail](primitives/macro-detail.md) sidebar arrival |
| 2.0-7.0 | Hard cut: the input. The request types (the longest beat), the send button lights | [prompt-type-send](primitives/prompt-type-send.md) 15 chars/s; `keyFrames()` drives the key clicks |
| 7.0-9.5 | Hard cut, new angle (turn +12°, yaw +15°): the work, shown honestly | [agent-status](primitives/agent-status.md) with the real elapsed time, or a progress line for a non-AI job |
| 9.5-13.0 | The result streams in row by row, the band on the newest | [stream-in](primitives/stream-in.md) stagger 0.18 s → [focus-follow](primitives/focus-follow.md) |
| 13.0-15.5 | Macro: the one row or number that proves it | [macro-detail](primitives/macro-detail.md) hero line, zoom 3.2, slow push |
| 15.5-18.5 | One click applies it; the state changes | [cursor-click](primitives/cursor-click.md) or [menu-pop](primitives/menu-pop.md) |
| 18.5-20.0 | Pull back to the whole window, then dim to black | [push-pull](primitives/push-pull.md) 2.2 → 1, 1.5 s; [blur-through](primitives/blur-through.md) to black |
| 20.0-20.6 | Black | |
| 20.6-22.6 | The benefit, one line | [title-card](primitives/title-card.md) |
| 22.6-24.4 | "Now available" | [end-card](primitives/end-card.md) |
| 24.4-30.0 | Mark + wordmark, held, cut to black | end-card lockup |

Sound: an [ambient bed](primitives/ambient-bed.md) rising with the fade-up and falling to silence under the lockup,
key clicks on the typed request only, a soft click on the cursor's press; the cuts and cards stay silent.

**Other surfaces, same spine** (ask → work → result → proof → end card):
- *A CLI or terminal tool:* `WindowChrome` lying flat (tilt 58 → 50°, turn -34 → -26°, zoom 2.9 → 3.5 over
  5.2 s), the startup screen drawing itself with [terminal-reveal](primitives/terminal-reveal.md) (0.6-3 s), the
  command typed with a block caret at 5 frames a key; the result's proof can be a second machine's window, same
  angle mirrored; end on [terminal-title](primitives/terminal-title.md) `NAME█ → AVAILABLE NOW█`.
- *A mobile app:* [phone-macro](primitives/phone-macro.md) replaces the window: the camera travels down the screen,
  the request types on the system keyboard with key popups, glass controls pop for the payoff.
- *A website or a page:* face-on [push-pull](primitives/push-pull.md) inside `BrowserChrome`, scrolling the page
  and pushing into one section per beat; no input beat, the "ask" is a click.
- *A desktop app:* `WindowChrome` with the app's real title instead of the browser.

## 2. An automation feature, 40 s, 16:9 (abstract)

The story: "when this happens, it does these things, on its own." No UI until the last third. Depth language:
abstract, white hairlines and mono caps on black.

| Time | Beat | Primitive and settings |
|---|---|---|
| 0-6 | Fade up on the dial; the readout swaps through four triggers | [dial-carousel](primitives/dial-carousel.md) every 1.5 s, caption `TRIGGER` |
| 6-7 | Whip to a steep close angle on the rim | [whip](primitives/whip.md) 0.8 s |
| 7-17 | The comet fires actions one by one round the ring, labels brightening | [orbit-ring](primitives/orbit-ring.md) every 1.8 s, zoom 1.6 |
| 17-19 | Pull back to the whole loop; the ring dims to 30% | orbit-ring wide, zoom 1.6 → 0.7, 2 s |
| 19-21 | Mono caps chapter: `RUNS ON ITS OWN` dissolving over the next shot | [title-card](primitives/title-card.md) mono |
| 21-29 | Proof in the product: a bare feed where three results post themselves, 3 s apart | [chat-stream](primitives/chat-stream.md) |
| 29-30 | Dim to black, black beat | blur-through |
| 30-33 | The feature's glyph draws, then glyph + name | [self-drawing-path](primitives/self-drawing-path.md), [end-card](primitives/end-card.md) glyph variant |
| 33-35 | "Now available" | end-card |
| 35-40 | Lockup | end-card |

## 3. The 9:16 short, adapted from film 1, 18 s

Same captures and components, re-framed at 1080 × 1920. The spine stays (ask → result → end card); the second
chapter goes.

| Time | Beat | What changes from 16:9 |
|---|---|---|
| 0-0.8 | Fade up on the tilted window | The plane overflows the tall frame; aim the camera so the input sits at 38% of height, not 50% |
| 0.6-4.5 | The request types | Same schedule; camera travels **down** the window (target y 130 → 360) instead of across |
| 1.4-4.5 | Headline under the plane, word by word | [word-reveal](primitives/word-reveal.md) rise style, 7.5% of width, at 72% of height (inside the safe zone) |
| 4.5-9.0 | The result streams in, the band on the newest row | [focus-follow](primitives/focus-follow.md), anchor 45%, one cut only |
| 9.0-11.5 | Macro on the proving row | macro-detail, zoom tuned so the row spans 80% of width |
| 11.5-12.2 | Dim to black | blur-through |
| 12.2-14.0 | "Now available" | end-card, line at 7% of width |
| 14.0-18.0 | Lockup at 38% of width, held | end-card |

For a mobile app the vertical frame is native: shoot [phone-macro](primitives/phone-macro.md) and skip the
re-aiming. Keep all text out of the top 12%, bottom 20% and right 12%. Render both masters from one `Root.tsx`,
one `<Composition>` each, sharing scene components and passing the frame size through `useVideoConfig()`.

## Composition skeleton

Scenes in a `<Series>`, each owning its own `useCurrentFrame()`; the kit's `EndCard` closes the film.

```tsx
import React from 'react';
import { AbsoluteFill, Series, useVideoConfig } from 'remotion';
import { TiltedPlane } from './scenes/TiltedPlane';
import { DepthOfField } from './scenes/DepthOfField';
import { BrowserChrome } from './scenes/BrowserChrome';
import { EndCard, Line, Lockup } from './scenes/EndCard';

const Mark: React.FC = () => (
  <svg viewBox="0 0 10 10" width="100%" height="100%">
    <circle cx={5} cy={5} r={4.5} fill="none" stroke="#f2f2f3" strokeWidth={1.2} />
  </svg>
);

/** One shot: the browser window tilted back as a slab, the camera drifting from the sidebar to the input. */
const Opening: React.FC = () => (
  <DepthOfField at={50} band={16} blur={7}>
    <TiltedPlane
      width={1400}
      height={860}
      from={{ x: 180, y: 240, zoom: 1.6, tilt: 30, turn: -12, yaw: -15 }}
      to={{ x: 520, y: 600, zoom: 1.8, tilt: 26, turn: -9, yaw: -12 }}
    >
      <BrowserChrome width={1400} height={860} url="yourproduct.com/app">
        {/* the captured screen: real rows, real copy */}
      </BrowserChrome>
    </TiltedPlane>
  </DepthOfField>
);

export const Launch: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Series>
        <Series.Sequence durationInFrames={Math.round(2 * fps)} name="opening">
          <Opening />
        </Series.Sequence>
        {/* …the demo shots, each its own component and Sequence… */}
        <Series.Sequence durationInFrames={Math.round(9.4 * fps)} name="end">
          <EndCard
            beats={[
              { content: <Line>Your benefit, in one line.</Line>, hold: 2 },
              { content: <Line tone="muted">Now available</Line>, hold: 1.8 },
              { content: <Lockup mark={<Mark />} name="yourproduct" />, hold: 5.6, last: true },
            ]}
          />
        </Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
```

Register it twice in `Root.tsx`: `<Composition id="Launch" component={Launch} width={1920} height={1080} fps={30}
durationInFrames={30 * 30} />` and the vertical master with `width={1080} height={1920}` and its own beat timing.
