# Macro detail (one control as the hero)

![Macro detail: start, middle, end](img/macro-detail.webp)

*Guide.* Blue: the control at macro. Red: the indicator sliding to the new option. Yellow: option labels; grey: neighbours in blur.

Camera & planes

**Looks like.** An extreme close-up of one button, toggle, pill or line of text, filling 30-60% of the frame
width with its neighbours falling into blur. The beat is a single state change: a segmented control slides from
"Diff" to "Guide", a status icon fills, a button presses. Native UI type at 3-4× reads as a headline.

**Use when.** The feature is one control or one state change: as the one macro of a film, when a single control
is the feature. A payoff usually reads in a normal framing; a macro per beat makes everything a highlight.

| Parameter | Default | Range and notes |
|---|---|---|
| scale | 3.2× native | 2.5-4; render the control at 2× and scale less if soft |
| indicator slide | 0.25 s | spring `{damping: 200}` or `bezier(0.16, 1, 0.3, 1)` |
| icon/colour swap | 0.2 s crossfade | |
| press | scale 1 → 0.97 → 1 over 6 frames | |
| shot length | 1.5-3 s | |

```tsx
import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';

/** A segmented control that switches from option `from` to `to` at `switchAt` seconds, shot at macro. */
export const SegmentedMacro: React.FC<{ options: string[]; from: number; to: number; switchAt?: number; scale?: number }> = ({
  options, from, to, switchAt = 0.8, scale = 3.2,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - switchAt * fps, fps, config: { damping: 200 }, durationInFrames: 0.3 * fps });
  const w = 84; // each option's width at 1×, px
  const index = from + (to - from) * p;
  return (
    <AbsoluteFill style={{ background: '#000', alignItems: 'center', justifyContent: 'center' }}>
      <div
        style={{
          scale,
          position: 'relative', display: 'flex', padding: 2, borderRadius: 8,
          background: '#16171a', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)',
          fontFamily: "'Inter', system-ui, sans-serif", fontSize: 13, fontWeight: 500,
        }}
      >
        <div
          style={{
            position: 'absolute', top: 2, bottom: 2, left: 2, width: w, borderRadius: 6,
            background: '#2a2b30', translate: `${index * w}px 0px`,
          }}
        />
        {options.map((o, i) => {
          const near = Math.max(0, 1 - Math.abs(index - i));
          return (
            <div key={o} style={{ position: 'relative', width: w, padding: '5px 0', textAlign: 'center', color: near > 0.5 ? '#f2f2f3' : '#8a8f98' }}>
              {o}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
```

Wrap it in a tilted plane (tilt about 25°, turn -12°) and a focus band so the neighbours blur.

**Variations.**
- *Hero line:* the key sentence of the answer at macro (one line ≈ 40-60% of frame width), tilt ≈ 30°, turn
  -15 to -20°, slow push, blur 8+ px at the edges. It replaces a separate headline card.
- *Sidebar arrival:* open on the app's sidebar corner; a new nav item grows in (`maxHeight` 0 → 28 px and opacity
  over 0.4 s ease-out), its selection highlight fades in 0.3 s later, then the camera follows into that view.
- *Logo carousel over the control:* partner logos swap above one macro control (crossfade with blur, about 1 s
  each) while the control pulls back 1.3 → 1.0 over 2 s.
- *Glowing button:* in a stylised film, `drop-shadow(0 0 12px accent)` on the primary button after a pull-back.

**Pairs with.** [tilted-plane](tilted-plane.md), [depth-of-field](depth-of-field.md),
[cursor-click](cursor-click.md), [rolling-word](rolling-word.md).

**Seen in.** [Introducing Linear Diffs @ 0:00-0:02](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=0s) (sidebar item), [0:13-0:14](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=13s), [0:24-0:27](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=24s), [0:39-0:44](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=39s) ·
[Introducing Linear Agent @ 0:41-0:45](https://www.youtube.com/watch?v=mRql2VJ99gM&t=41s) (hero line) ·
[Introducing Code Intelligence @ 0:19-0:21](https://www.youtube.com/watch?v=eKDf7I0TYpg&t=19s) ·
[Deeplink to AI coding tools @ 0:00-0:02](https://www.youtube.com/watch?v=Cz52m0vRggk&t=0s) (logos over a control) ·
[Cursor cloud agents for Linear @ 0:27-0:29](https://www.youtube.com/watch?v=1h_KVdzL7jE&t=27s) ·
[Product Intelligence @ 0:19-0:20](https://www.youtube.com/watch?v=rGvQ_rnCmyc&t=19s) (chips, tilted, no cursor).