# Arc in (the hinge)

![Arc in: start, middle, end](img/arc-in.webp)

*Guide.* Grey: the window already in the frame. Red: the second window, swinging in on one arc about a pivot in front of the stack. Blue: its card, landing over the first window. Yellow: text.

Camera & planes · kit: `assets/path.ts` (`approach`)

**Looks like.** A window enters on one arc about a pivot in front of the stack, like a door or a page swinging
in. Its angle falls from about 70° toward 0 fast, then keeps creeping past it, so it never settles: one
trajectory, no second phase, no stop. It comes from close to the camera and to one side, and lands over the
window already there, covering most of it. The window beneath dims and softens as it is covered.

**Use when.** A second person, session or result joins the shot without a cut; the moment one window lands on
another (a handoff, a reply arriving). Time it so the window's payoff (its card, its first line) lands as it
arrives.

| Parameter | Default | Range and notes |
|---|---|---|
| start angle | 70° | 60-75° on the arc |
| pivot radius | 1500 px | the window sits on a circle whose centre is in front of the stack, so it stays in front |
| time constant τ | a third of the time to its payoff | 95% of the way at 3τ |
| creep | 0.5°/s | it keeps turning after it arrives; never 0 |
| turn of the window | rotateY = -0.6 × the arc angle | plus a little rotateX and roll that fade out with the swing |
| beneath | dim 0 → 0.45, blur 0 → 2 px | eased in with the swing |

```tsx
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

const rad = (d: number) => (d * Math.PI) / 180;

/** `front` swings in on one arc over `back` and never settles. Both are w × h sheets (the same size). */
export const ArcIn: React.FC<{
  back: React.ReactNode;
  front: React.ReactNode;
  w: number;
  h: number;
  /** Seconds the swing starts; at 0 it is already under way on the first frame. */
  at?: number;
  /** Degrees on the arc when the swing starts. */
  start?: number;
  radius?: number;
  /** Seconds: the exponential's time constant. */
  tau?: number;
  /** Degrees per second it keeps turning once in. */
  creep?: number;
  /** Where the front sheet ends up over the back one, px. */
  offset?: [number, number];
  /** The camera on the stage. */
  view?: { tilt: number; turn: number; zoom: number };
}> = ({ back, front, w, h, at = 0, start = 70, radius = 1500, tau = 0.8, creep = 0.5, offset = [120, 140], view = { tilt: 22, turn: -10, zoom: 0.7 } }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const k = s < at ? 0 : 1 - Math.exp(-(s - at) / tau);
  const alpha = start * (1 - k) - creep * Math.max(0, s - at);
  const a = rad(alpha);
  const fx = offset[0] + radius * Math.sin(a);
  const fz = 16 + radius * (1 - Math.cos(a));
  const fy = offset[1] - 200 * (1 - k);
  const sheet: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: w, height: h, transformStyle: 'preserve-3d', transformOrigin: '50% 50%' };
  return (
    <AbsoluteFill style={{ background: '#000', perspective: 1600 }}>
      <div
        style={{
          position: 'absolute', left: '50%', top: '50%', transformStyle: 'preserve-3d',
          transform: `scale(${view.zoom}) rotateX(${view.tilt}deg) rotateZ(${view.turn}deg) translate(${-(w + offset[0]) / 2}px, ${-(h + offset[1]) / 2}px)`,
        }}
      >
        {/* the window beneath drifts on its own, slowly up and back, and softens as it is covered */}
        <div style={{ ...sheet, transform: `translate3d(0px, ${-5 * s}px, ${-8 * s}px) rotateZ(${-0.1 * s}deg)` }}>
          <div style={{ filter: k > 0.02 ? `blur(${2 * k}px)` : undefined }}>{back}</div>
          <div style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${0.45 * k})` }} />
        </div>
        {s >= at ? (
          <div style={{ ...sheet, transform: `translate3d(${fx}px, ${fy}px, ${fz}px) rotateX(${8 * (1 - k)}deg) rotateY(${-0.6 * alpha}deg) rotateZ(${4 * (1 - k)}deg)` }}>
            {front}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
```

The swing is `approach()` from `assets/path.ts` (`1 - exp(-(s - s0) / τ)`) plus the creep. With a tilted-plane
camera, put both windows on one stage inside `TiltedPlane` and place each with its own `translate3d` and
rotations (keep `preserve-3d` on every wrapper so the slabs show). Keep the pivot in front: with the near edge
closer than the `perspective` distance Chrome drops the whole plane, so check the first frames.

**Variations.**
- *From the side:* the same arc from off-frame right with no rise (`fy` constant): a page turning onto the stack.
- *Opposite hinges:* two windows each turning on their own hinge, one swinging forward while the other recedes;
  never the same rotation on both.
- *Slide that never settles:* drop the arc and move x only, `x = rest + 1750 × (1 - k)`: fast in, still creeping
  at the shot's end. It replaces an ease-out that stops dead.

**Pairs with.** [paper-stack](paper-stack.md), [camera-orbit](camera-orbit.md), [end-card](end-card.md) (*Title
over the last shot*: the window keeps creeping under the name).

**Seen in.** A built short (a two-person terminal teaser): the second person's window swings in over the first
person's as the plan reaches her, 70° → 0 on a 1500 px arc, and keeps turning at 0.5°/s to the fade.
