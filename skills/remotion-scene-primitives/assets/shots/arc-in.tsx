/**
 * Arc in: `front` swings in on one arc about a pivot over `back` and never settles, while `back` drifts on its own
 * path and dims as it is covered. Motion lives in arc-in.view.ts (pure); this file renders it. Needs ../path,
 * ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; keep `preserve-3d` on the stage and both sheet
 * wrappers (put blur and dim on the content inside a sheet, never on a wrapper), so slabs show.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, swingAt, view, type ArcMotion } from './arc-in.view';

export { defaults, swingAt, view, type ArcMotion } from './arc-in.view';

export type ArcInProps = Partial<ArcMotion> & {
  /** The window already in the frame, and the one swinging in: any UI, both w x h. */
  back: React.ReactNode;
  front: React.ReactNode;
  perspective?: number;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const ArcIn: React.FC<ArcInProps> = ({ back, front, perspective = 1600, clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const m = { ...defaults, ...motion, lead, seconds: motion.seconds ?? seconds };
  const v = view(t, m);
  const pose = v.pose!;
  const [b, f] = v.layers;
  const k = swingAt(t, m);
  const sheet: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: m.w, height: m.h, transformStyle: 'preserve-3d', transformOrigin: '50% 50%' };
  const place = (l: typeof b) => `translate3d(${l.x}px, ${l.y}px, ${l.z ?? 0}px) rotateX(${l.rx ?? 0}deg) rotateY(${l.ry ?? 0}deg) rotateZ(${l.rz ?? 0}deg)`;
  return (
    <AbsoluteFill style={{ background: '#000', perspective }}>
      <div
        style={{
          position: 'absolute', left: '50%', top: '50%', transformStyle: 'preserve-3d',
          transform: `scale(${pose.zoom}) rotateX(${pose.tilt}deg) rotateZ(${pose.turn}deg) translate(${-pose.x}px, ${-pose.y}px)`,
        }}
      >
        <div style={{ ...sheet, transform: place(b) }}>
          <div style={{ filter: k > 0.02 ? `blur(${2 * k}px)` : undefined }}>{back}</div>
          <div style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${0.45 * k})` }} />
        </div>
        {f.opacity ? <div style={{ ...sheet, transform: place(f) }}>{front}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
