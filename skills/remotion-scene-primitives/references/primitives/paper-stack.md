# Paper stack (falling cards)

![Paper stack: start, middle, end](img/paper-stack.webp)

*Guide.* 9:16. Blue: the front sheet, the subject, arriving from close and above on its own path. Red: the sheet beneath, dimmed and softened, drifting up and back on a different path. Their offsets change from frame to frame: they never move as one. Yellow: text.

Camera & planes

**Looks like.** Two or three sheets of the same size overlap heavily, like paper on paper: the front one covers
most of the one beneath, which shows only along an edge or a corner. Each sheet drifts on its own path, with its
own tilt and timing, like playing cards falling in slow motion. The one beneath is dimmer and softer and catches
a soft shadow from the one above. Size differences come only from depth, never from the crop.

**Use when.** Two people, two sessions, before and after, a request and its reply: any two-window story, and in
9:16 especially, where side by side doesn't fit. It replaces [depth-stack](depth-stack.md)'s diagonal fan in
vertical formats.

| Parameter | Default | Range and notes |
|---|---|---|
| sheet size | the same crop for all | page-like, about 1:1.2 to 1:1.6 in 9:16 ([window-chrome](window-chrome.md), *Crop to the action*) |
| overlap | the front covers 60-80% of the back | offset by an edge's worth: 80-260 px |
| z gap | 16-40 px | plus a soft shadow at (+16, +24), blur 30 px |
| back sheet drift | y -5 px/s, z -8 px/s, roll -0.1°/s | slow, up and back, to the end of the shot |
| front sheet | its own path | an [arc-in](arc-in.md), a slide that never settles, or a slow zoom, tilt and roll |
| beneath | dim 0.45, blur 2-2.5 px | on the sheet's content, not on a `preserve-3d` parent |

```tsx
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

type Motion = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number };
export type Sheet = {
  content: React.ReactNode;
  /** Where the sheet is on frame 0 (px on the stage, degrees). */
  at: Motion;
  /** Its own drift, per second: give no two sheets the same. */
  drift?: Motion;
  /** An offset that decays from frame 0 (time constant `tau`, s) and never quite settles: the sheet's arrival. */
  enter?: Motion & { tau: number };
  /** For a sheet beneath: darken and soften it. */
  dim?: number;
  soft?: number;
};

const KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz'] as const;

/** Same-size sheets overlapping like paper, back to front, each on its own path. */
export const PaperStack: React.FC<{ sheets: Sheet[]; w: number; h: number; tilt?: number; turn?: number; zoom?: number }> = ({
  sheets, w, h, tilt = 24, turn = -10, zoom = 0.85,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const place = (sh: Sheet) => {
    const p: Record<(typeof KEYS)[number], number> = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
    for (const k of KEYS) {
      const decay = sh.enter ? Math.exp(-s / sh.enter.tau) : 0;
      p[k] = (sh.at[k] ?? 0) + (sh.drift?.[k] ?? 0) * s + (sh.enter?.[k] ?? 0) * decay;
    }
    return `translate3d(${p.x}px, ${p.y}px, ${p.z}px) rotateX(${p.rx}deg) rotateY(${p.ry}deg) rotateZ(${p.rz}deg)`;
  };
  return (
    <AbsoluteFill style={{ background: '#000', perspective: 1600 }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', transformStyle: 'preserve-3d', transform: `scale(${zoom}) rotateX(${tilt}deg) rotateZ(${turn}deg)` }}>
        {sheets.map((sh, i) => (
          <div key={i} style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, transformStyle: 'preserve-3d', transformOrigin: '50% 50%', transform: place(sh) }}>
            {i > 0 ? (
              // the soft shadow this sheet casts on the one beneath
              <div style={{ position: 'absolute', left: 16, top: 24, width: w, height: h, borderRadius: 30, background: 'rgba(0,0,0,0.85)', filter: 'blur(30px)', transform: 'translateZ(-6px)' }} />
            ) : null}
            <div style={{ position: 'relative', filter: sh.soft ? `blur(${sh.soft}px)` : undefined }}>{sh.content}</div>
            {sh.dim ? <div style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${sh.dim})` }} /> : null}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
```

Usage, two sessions in 9:16: `sheets={[{ content: <A/>, at: { x: -60, y: -120 }, drift: { y: -5, z: -8, rz: -0.1 },
dim: 0.45, soft: 2 }, { content: <B/>, at: { x: 80, y: 160, z: 24, rz: 2 }, drift: { x: 3, rz: 0.15, ry: -0.4 },
enter: { y: -500, z: 600, tau: 0.9 } }]}`. Run the shot's camera on its own path too (a slow push, a yaw sweep),
so three things move, each its own way. The blur and dim sit on each sheet's content, never on the stage, so the
stage keeps `preserve-3d` and the slabs show.

**Variations.**
- *One arrives:* the back sheet is in frame from the start; the front one comes in on an [arc-in](arc-in.md).
- *Moving out from under:* the back sheet slides slowly to one side, staying partly covered the whole time.
- *Three sheets:* a third peeks along the other edge; more than three reads as a pile, not paper.
- *Into the end:* every sheet keeps its drift under the name ([end-card](end-card.md), *Title over the last
  shot*).

**Pitfall.** One rig moving every sheet: two windows whose transforms change by the same amount each frame read
as one card. Give each sheet its own drift, tilt and timing.

**Pairs with.** [arc-in](arc-in.md), [camera-orbit](camera-orbit.md), [depth-of-field](depth-of-field.md) (the
band on the front sheet, moving once at most), [window-chrome](window-chrome.md).

**Seen in.** A built short (a two-person terminal teaser): two same-size 30 × 90 terminal crops, the second
person's covering most of the first's, his drifting up and back at 5 and 8 px/s while hers arcs in and keeps
turning to the fade.
