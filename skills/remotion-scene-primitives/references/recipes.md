# Recipes

Three complete films as beat lists, the 45 s beat sheet, the 9:16 rules, and the composition skeleton they share. Times in seconds at 30 fps. Product
names and copy are placeholders: put your product's real screens and lines in their place.

## Contents

- [1. A web app's feature launch, 30 s, 16:9 (tilted)](#1-a-web-apps-feature-launch-30-s-169-tilted)
- [2. An automation feature, 40 s, 16:9 (abstract)](#2-an-automation-feature-40-s-169-abstract)
- [3. A 9:16 teaser, 34 s (tilted, two windows)](#3-a-916-teaser-34-s-tilted-two-windows)
- [Beat sheet: 45 s](#beat-sheet-45-s)
- [Aspect ratios and 9:16](#aspect-ratios-and-916)
- [Composition skeleton](#composition-skeleton)

## 1. A web app's feature launch, 30 s, 16:9 (tilted)

The story: a person asks the app for something in one input, and it does a piece of work they used to do by hand.
Depth language: tilted, one browser window lying back on black as a slab, a focus band.

| Time | Beat | Primitive and settings |
|---|---|---|
| 0.0-0.8 | Fade up from black onto the window already tilted and drifting, camera close on the sidebar | [tilted-plane](primitives/tilted-plane.md) tilt 30°, turn -12°, yaw -15°, zoom 1.6; [window-chrome](primitives/window-chrome.md) `BrowserChrome` pt 1.8, depth 3%; [depth-of-field](primitives/depth-of-field.md) band 16%, blur 7 px |
| 0.4-2.0 | The feature's new nav item grows in; its selection fades in | [macro-detail](primitives/macro-detail.md) sidebar arrival |
| 2.0-7.0 | Hard cut: the input. The request types (the longest beat), the send button lights | [prompt-type-send](primitives/prompt-type-send.md) at a human `fluent` ≈6.5-7 chars/s (`cps` 7; a long request is cut in the middle, not typed faster); `keyStrokes()` (`assets/keys.ts`) feeds the `keyboard-sounds` skill's `<KeyClicks strokes>` |
| 7.0-9.5 | Hard cut, new angle (turn +12°, yaw +15°): the work, shown honestly | [agent-status](primitives/agent-status.md) with the real elapsed time, or a progress line for a non-AI job |
| 9.5-13.0 | The result streams in row by row, the band on the newest | [stream-in](primitives/stream-in.md) stagger 0.18 s → [focus-follow](primitives/focus-follow.md) |
| 13.0-15.5 | Macro: the one row or number that proves it | [macro-detail](primitives/macro-detail.md) hero line, zoom 3.2, slow push |
| 15.5-18.5 | One click applies it; the state changes | [cursor-click](primitives/cursor-click.md) or [menu-pop](primitives/menu-pop.md) |
| 18.5-20.0 | Pull back to the whole window, then dim to black | [push-pull](primitives/push-pull.md) 2.2 → 1, 1.5 s; [blur-through](primitives/blur-through.md) to black |
| 20.0-20.6 | Black | |
| 20.6-22.6 | The benefit, one line | [title-card](primitives/title-card.md) |
| 22.6-24.4 | "Now available" | [end-card](primitives/end-card.md) |
| 24.4-30.0 | Mark + wordmark, held, cut to black | end-card lockup |

This is a launch-film cut: a payoff per beat, a hard cut and a new angle per beat. For a teaser, drop half the rows
to glimpses, let one move carry several beats, and end on the name over the last shot (see film 3).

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

## 3. A 9:16 teaser, 34 s (tilted, two windows)

Composed for the tall frame, not cropped from film 1. The story: one person starts something in a window, a second
window joins, and both get to work. Few cuts, one move per shot, each on its own clock; the beats happen inside
the frame while the camera keeps going. Every window is cropped to the rows and columns in play, page-like.

| Time | What happens in the frame | The move, and the primitives |
|---|---|---|
| 0-5 | Already moving on frame 0: the camera circles the first window from its header down to the input as the command types (the first keys land while the input is still coming into view) | One [orbit](primitives/camera-orbit.md), yaw +18° → -20°, linear; the band on the typed line, angled with the plane ([depth-of-field](primitives/depth-of-field.md)); one rack, to the reply |
| 5-11 | The first window's reply; the second window arrives over it, already doing something as it lands | One pull-back, linear; the second window on its own [arc-in](primitives/arc-in.md) ([paper-stack](primitives/paper-stack.md)), the first dimming and softening beneath |
| 11-17 | Hard cut: the camera is already sliding up the first window; the next prompt types as it passes | One `steady()` move, carried at the same speed across the next cut ([travel-through](primitives/travel-through.md)) |
| 17-30 | One shot, no cut: two same-size cropped sheets, the front covering most of the back; the result arrives on one, the other answers | Each sheet on its own drift ([paper-stack](primitives/paper-stack.md)); the camera's own slow push and yaw; the band moves once, to the payoff |
| 30-34 | The name over the still-moving windows as they fade and soften; the tagline on its own line | [end-card](primitives/end-card.md), *Title over the last shot*; no mark unless the brand needs one |

Waiting time is trimmed, not held: idle before keys, the wait after Enter, model time (sped behind a soft blur
with an honest marker, or cut). Most strings pass as glimpses; only the reply in 0-5 and the payoff in 17-30 must
read. No headline over the product: the windows are the film.

Keep all text out of the top 12%, bottom 20% and right 12%. For a mobile app the vertical frame is native: shoot
[phone-macro](primitives/phone-macro.md) and travel down the screen. Render both masters from one `Root.tsx`, one
`<Composition>` each, sharing scene components and passing the frame size through `useVideoConfig()`; give the
vertical one its own shots, not film 1's re-aimed.

## Beat sheet: 45 s

A bigger feature, two chapters. Each line is a beat: seconds, what happens, the primitive (the 15 s and 30 s
sheets are in SKILL.md).

- 0-10 abstract establish: the idea as a diagram · [orbit-ring](primitives/orbit-ring.md) / [converging-strands](primitives/converging-strands.md) / [dial-carousel](primitives/dial-carousel.md)
- 10-12 chapter title in mono caps, dissolving into the next shot · [title-card](primitives/title-card.md)
- 12-30 the product: ask → work → result as in the 30 s film, cut tighter
- 30-35 breadth: variants in depth or a question swap montage · [depth-stack](primitives/depth-stack.md) / prompt-type-send variation
- 35-37 tagline or typed product name · title-card / [terminal-title](primitives/terminal-title.md)
- 37-45 availability → lockup · [end-card](primitives/end-card.md)

## Aspect ratios and 9:16

The films are 16:9, with a few cinematic ≈2:1 masters and two 4:3; none are vertical. Compose 16:9 with the
subject in the centre 60% so it survives crops. For 9:16 (1080 × 1920):

- **Compose for the tall frame, don't crop a wide one.** A 9:16 film is its own composition: pick shots for it.
  Tilted planes overflow every edge anyway: keep the plane and re-aim the camera.
- **Narrow, page-like windows.** A 120- or 144-column terminal shrunk to fit looks silly. Crop each window to the
  rows and columns in play ([window-chrome](primitives/window-chrome.md), *Crop to the action*) so it
  reads as a page, about 1:1.2 to 1:1.6.
- **Overlap like paper.** "Stacked" means paper on paper, not one above the other. Two windows overlap a lot: the
  front one large, covering most of the back one; stacked windows the same size, differing only by depth
  ([paper-stack](primitives/paper-stack.md)). Crop away empty real estate before shrinking anything.
- **Use the height for travel**: the camera moves down or up a window, or past one window to the next
  ([travel-through](primitives/travel-through.md)).
- **Stack text with the picture.** The headline goes under or over the plane (upper or lower third), not on it.
- **Size by width.** Titles at 6-8% of frame *width* (≈3.5-4% of height); the end lockup about 35-40% of width.
- **Safe zones.** Keep text out of the top 12%, the bottom 20% and the right 12% (platform UI covers them).
- **Shorter.** 12-20 s; cut the second chapter, keep the ask → result → end card spine.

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
